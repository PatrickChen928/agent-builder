import type {
  ExecutionPlan,
  PlanNode,
  ExecutionTrace,
  ExecutionNodeStatus,
  ExecutionEvent,
} from "@/types/agent-v2";
import { getToolRegistry } from "../tools";
import { LLMManager } from "../llm";
import type { LLMConfig } from "../llm/types";
import type { MCPManager } from "../mcp/manager";

type EventCallback = (event: ExecutionEvent) => void;

interface NodeExecution {
  node: PlanNode;
  status: ExecutionNodeStatus;
  input?: unknown;
  output?: unknown;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  tokensUsed: number;
  durationMs: number;
}

/**
 * Scheduler - 并行执行调度器
 * 负责构建执行 DAG、调度并行任务、管理执行状态
 */
export class Scheduler {
  private maxParallel: number;
  private modelConfig: LLMConfig;
  private onEvent?: EventCallback;
  private mcpManager?: MCPManager;

  constructor(
    maxParallel: number,
    modelConfig: LLMConfig,
    onEvent?: EventCallback,
    mcpManager?: MCPManager
  ) {
    this.maxParallel = maxParallel;
    this.modelConfig = modelConfig;
    this.onEvent = onEvent;
    this.mcpManager = mcpManager;
  }

  /**
   * 执行计划
   */
  async execute(
    plan: ExecutionPlan,
    context: Record<string, unknown> = {}
  ): Promise<{ traces: ExecutionTrace[]; result: unknown }> {
    // 构建邻接表和入度表
    const adjacency = new Map<string, string[]>();
    const inDegree = new Map<string, number>();
    const nodeMap = new Map<string, PlanNode>();
    const executions = new Map<string, NodeExecution>();

    // 初始化
    for (const node of plan.nodes) {
      nodeMap.set(node.id, node);
      adjacency.set(node.id, []);
      inDegree.set(node.id, 0);
      executions.set(node.id, {
        node,
        status: "pending",
        tokensUsed: 0,
        durationMs: 0,
      });
    }

    // 构建依赖关系
    for (const edge of plan.edges) {
      adjacency.get(edge.from)?.push(edge.to);
      inDegree.set(edge.to, (inDegree.get(edge.to) || 0) + 1);
    }

    // 找出所有入度为 0 的节点（可以立即执行）
    const ready: string[] = [];
    for (const [nodeId, degree] of inDegree) {
      if (degree === 0) {
        ready.push(nodeId);
      }
    }

    // 存储每个节点的输出，供后续节点使用
    const outputs = new Map<string, unknown>();
    outputs.set("_context", context);
    outputs.set("_task", plan.task);

    // 执行队列
    const executing = new Set<string>();
    let lastResult: unknown = null;

    // 并行执行循环
    while (ready.length > 0 || executing.size > 0) {
      // 启动新任务（不超过并行限制）
      while (ready.length > 0 && executing.size < this.maxParallel) {
        const nodeId = ready.shift()!;
        executing.add(nodeId);

        // 异步执行节点
        this.executeNode(nodeId, nodeMap.get(nodeId)!, outputs, executions)
          .then((output) => {
            outputs.set(nodeId, output);
            executing.delete(nodeId);

            // 更新依赖此节点的其他节点的入度
            for (const nextId of adjacency.get(nodeId) || []) {
              const newDegree = (inDegree.get(nextId) || 1) - 1;
              inDegree.set(nextId, newDegree);
              if (newDegree === 0) {
                ready.push(nextId);
              }
            }

            lastResult = output;
          })
          .catch((error) => {
            executing.delete(nodeId);
            const exec = executions.get(nodeId)!;
            exec.status = "failed";
            exec.error = error.message;
            this.emitEvent({ type: "node_failed", node_id: nodeId, error: error.message });
          });
      }

      // 等待一个任务完成
      if (executing.size > 0) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    // 构建执行轨迹
    const traces: ExecutionTrace[] = Array.from(executions.values()).map((exec) => ({
      node_id: exec.node.id,
      status: exec.status,
      started_at: exec.startedAt?.toISOString(),
      completed_at: exec.completedAt?.toISOString(),
      input: exec.input,
      output: exec.output,
      tool_used: exec.node.tool_id,
      tokens_used: exec.tokensUsed,
      duration_ms: exec.durationMs,
      error: exec.error,
    }));

    return { traces, result: lastResult };
  }

  /**
   * 执行单个节点
   */
  private async executeNode(
    nodeId: string,
    node: PlanNode,
    outputs: Map<string, unknown>,
    executions: Map<string, NodeExecution>
  ): Promise<unknown> {
    const exec = executions.get(nodeId)!;
    exec.status = "running";
    exec.startedAt = new Date();

    this.emitEvent({ type: "node_started", node_id: nodeId });

    const startTime = Date.now();

    try {
      let result: unknown;

      // 准备输入（收集所有前置节点的输出）
      const input = {
        task: outputs.get("_task"),
        context: outputs.get("_context"),
        previousOutputs: Object.fromEntries(outputs),
      };
      exec.input = input;

      switch (node.type) {
        case "tool":
          result = await this.executeToolNode(node, input);
          break;
        case "llm":
          result = await this.executeLLMNode(node, input);
          break;
        case "aggregator":
          result = await this.executeAggregatorNode(node, input);
          break;
        default:
          result = await this.executeLLMNode(node, input);
      }

      exec.status = "completed";
      exec.output = result;
      exec.completedAt = new Date();
      exec.durationMs = Date.now() - startTime;

      this.emitEvent({
        type: "node_completed",
        node_id: nodeId,
        output: result,
        duration_ms: exec.durationMs,
      });

      return result;
    } catch (error) {
      exec.status = "failed";
      exec.error = error instanceof Error ? error.message : "Unknown error";
      exec.completedAt = new Date();
      exec.durationMs = Date.now() - startTime;
      throw error;
    }
  }

  /**
   * 执行 Tool 节点
   */
  private async executeToolNode(node: PlanNode, input: unknown): Promise<unknown> {
    if (!node.tool_id) {
      throw new Error(`Tool node ${node.id} has no tool_id`);
    }

    // 检查工具是否是 MCP 工具 (格式: mcp:serverId:toolName)
    if (node.tool_id.startsWith("mcp:") && this.mcpManager) {
      const parts = node.tool_id.split(":");
      if (parts.length >= 3) {
        const serverId = parts[1];
        const toolName = parts.slice(2).join(":");

        const result = await this.mcpManager.callTool(serverId, {
          name: toolName,
          arguments: input as Record<string, unknown>,
        });

        if (!result.success) {
          throw new Error(result.error || "MCP tool execution failed");
        }

        return result.content;
      }
    }

    // 尝试内置工具
    const registry = getToolRegistry();
    const response = await registry.execute({
      id: node.id,
      name: node.tool_id,
      arguments: input as Record<string, unknown>,
    });

    if (!response.result.success) {
      // 如果内置工具失败，尝试通过 MCP 智能调用
      if (this.mcpManager) {
        const mcpResult = await this.mcpManager.smartCallTool({
          name: node.tool_id,
          arguments: input as Record<string, unknown>,
        });

        if (mcpResult.success) {
          return mcpResult.content;
        }
      }

      throw new Error(response.result.error || "Tool execution failed");
    }

    return response.result.data;
  }

  /**
   * 执行 LLM 节点
   */
  private async executeLLMNode(node: PlanNode, input: unknown): Promise<unknown> {
    const prompt = `Task: ${node.description}

Input:
${JSON.stringify(input, null, 2)}

Please complete this task and provide the result.`;

    const response = await LLMManager.chat(
      [{ role: "user", content: prompt }],
      this.modelConfig
    );

    return response.content;
  }

  /**
   * 执行聚合节点
   */
  private async executeAggregatorNode(node: PlanNode, input: unknown): Promise<unknown> {
    const prompt = `Task: ${node.description}

You need to aggregate and synthesize the following results:
${JSON.stringify(input, null, 2)}

Please combine these results into a coherent final output.`;

    const response = await LLMManager.chat(
      [{ role: "user", content: prompt }],
      this.modelConfig
    );

    return response.content;
  }

  /**
   * 发送执行事件
   */
  private emitEvent(event: ExecutionEvent): void {
    this.onEvent?.(event);
  }
}
