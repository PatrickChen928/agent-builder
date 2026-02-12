import { Planner } from "./planner";
import { Scheduler } from "./scheduler";
import { Evaluator, type EvaluationResult } from "./evaluator";
import { getCapabilitiesByIds, buildSystemPrompt } from "../capabilities";
import { MCPManager, createMCPManager } from "../mcp";
import type {
  AgentV2,
  ExecutionPlan,
  ExecutionTrace,
  ExecutionStats,
  ExecutionEvent,
  ExecutionV2,
} from "@/types/agent-v2";
import type { LLMConfig } from "../llm/types";

export interface EngineConfig {
  maxParallel: number;
  qualityThreshold: number;
  maxOptimizeIterations: number;
  timeoutSeconds: number;
}

type EventCallback = (event: ExecutionEvent) => void;

/**
 * AgentEngine - 智能执行引擎
 * 整合 Planner、Scheduler、Evaluator 实现完整的执行流程
 */
export class AgentEngine {
  private agent: AgentV2;
  private config: EngineConfig;
  private planner: Planner;
  private scheduler: Scheduler;
  private evaluator: Evaluator;
  private onEvent?: EventCallback;
  private mcpManager?: MCPManager;

  constructor(agent: AgentV2, onEvent?: EventCallback) {
    this.agent = agent;
    this.onEvent = onEvent;

    this.config = {
      maxParallel: agent.execution_config.max_parallel,
      qualityThreshold: agent.execution_config.quality_threshold,
      maxOptimizeIterations: agent.execution_config.max_optimize_iterations,
      timeoutSeconds: agent.execution_config.timeout_seconds,
    };

    // 初始化 MCP Manager
    if (agent.mcp_connections.length > 0) {
      this.mcpManager = createMCPManager(agent.mcp_connections);
    }

    const plannerConfig = this.buildModelConfig(agent.model_config.planner);
    const executorConfig = this.buildModelConfig(agent.model_config.executor);
    const evaluatorConfig = this.buildModelConfig(agent.model_config.evaluator);

    this.planner = new Planner(plannerConfig);
    this.scheduler = new Scheduler(
      this.config.maxParallel,
      executorConfig,
      onEvent,
      this.mcpManager
    );
    this.evaluator = new Evaluator(evaluatorConfig, this.config.qualityThreshold);
  }

  /**
   * 连接所有 MCP 服务器
   */
  async connectMCP(): Promise<void> {
    if (this.mcpManager) {
      await this.mcpManager.connectAll();
    }
  }

  /**
   * 断开所有 MCP 服务器
   */
  async disconnectMCP(): Promise<void> {
    if (this.mcpManager) {
      await this.mcpManager.disconnectAll();
    }
  }

  /**
   * 获取所有可用工具（内置 + MCP）
   */
  getAvailableTools(): string[] {
    const builtinTools = this.agent.tools
      .filter((t) => t.enabled)
      .map((t) => t.tool_id);

    const mcpTools = this.mcpManager
      ? this.mcpManager.getFlatTools().map((t) => `mcp:${t.serverId}:${t.tool.name}`)
      : [];

    return [...builtinTools, ...mcpTools];
  }

  /**
   * 执行任务
   */
  async run(task: string): Promise<ExecutionV2> {
    const executionId = crypto.randomUUID();
    const startTime = Date.now();

    let plan: ExecutionPlan;
    let traces: ExecutionTrace[] = [];
    let result: unknown = null;
    let status: ExecutionV2["status"] = "planning";
    let optimizationCount = 0;

    try {
      // 0. 连接 MCP 服务器
      await this.connectMCP();

      // 1. 规划阶段
      this.emitEvent({ type: "node_started", node_id: "planner" });

      const capabilities = getCapabilitiesByIds(this.agent.capabilities);
      const availableTools = this.getAvailableTools();

      plan = await this.planner.plan(task, capabilities, availableTools);

      // 验证计划
      const validation = this.planner.validatePlan(plan);
      if (!validation.valid) {
        throw new Error(`Invalid plan: ${validation.errors.join(", ")}`);
      }

      this.emitEvent({ type: "plan_created", plan });
      status = "executing";

      // 2. 执行阶段（带闭环优化）
      let evaluation: EvaluationResult | null = null;

      for (let iteration = 0; iteration <= this.config.maxOptimizeIterations; iteration++) {
        const execResult = await this.scheduler.execute(plan, {
          task,
          systemPrompt: buildSystemPrompt(capabilities),
        });

        traces = execResult.traces;
        result = execResult.result;

        // 3. 评估阶段
        status = "evaluating";

        // 快速检查
        if (this.evaluator.quickCheck(result, traces)) {
          evaluation = await this.evaluator.evaluate(task, result, traces);

          if (evaluation.satisfied) {
            status = "completed";
            break;
          }
        } else {
          evaluation = {
            satisfied: false,
            score: 0,
            issues: ["Quick check failed"],
            suggestions: [],
          };
        }

        // 4. 优化阶段
        if (iteration < this.config.maxOptimizeIterations) {
          status = "optimizing";
          optimizationCount++;

          const strategy = await this.evaluator.determineOptimizationStrategy(
            task,
            result,
            evaluation
          );

          this.emitEvent({
            type: "optimization_started",
            node_id: "optimizer",
            reason: evaluation.issues.join("; "),
          });

          // 根据策略调整计划
          plan = await this.optimizePlan(plan, strategy, evaluation);

          this.emitEvent({
            type: "optimization_completed",
            node_id: "optimizer",
            improvement: `Applied strategy: ${strategy}`,
          });
        }
      }

      // 计算统计信息
      const stats = this.calculateStats(traces, startTime, optimizationCount);

      this.emitEvent({
        type: "execution_completed",
        result,
        stats,
      });

      // 断开 MCP 连接
      await this.disconnectMCP();

      return {
        id: executionId,
        agent_id: this.agent.id,
        user_id: this.agent.user_id,
        task,
        plan,
        trace: traces,
        result,
        status: "completed",
        stats,
        created_at: new Date(startTime).toISOString(),
        completed_at: new Date().toISOString(),
      };
    } catch (error) {
      // 断开 MCP 连接
      await this.disconnectMCP();

      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      this.emitEvent({
        type: "execution_failed",
        error: errorMessage,
      });

      return {
        id: executionId,
        agent_id: this.agent.id,
        user_id: this.agent.user_id,
        task,
        plan: plan! || { task, nodes: [], edges: [] },
        trace: traces,
        result: null,
        status: "failed",
        stats: this.calculateStats(traces, startTime, optimizationCount),
        created_at: new Date(startTime).toISOString(),
        completed_at: new Date().toISOString(),
      };
    }
  }

  /**
   * 流式执行（返回事件流）
   */
  async *runStream(task: string): AsyncIterable<ExecutionEvent> {
    const events: ExecutionEvent[] = [];
    let resolveWait: (() => void) | null = null;
    let done = false;

    // 设置事件收集
    const originalOnEvent = this.onEvent;
    this.onEvent = (event) => {
      events.push(event);
      originalOnEvent?.(event);
      resolveWait?.();

      if (event.type === "execution_completed" || event.type === "execution_failed") {
        done = true;
      }
    };

    // 启动执行（不等待完成）
    const runPromise = this.run(task);

    // 流式返回事件
    while (!done) {
      while (events.length > 0) {
        yield events.shift()!;
      }

      if (!done) {
        await new Promise<void>((resolve) => {
          resolveWait = resolve;
          setTimeout(resolve, 100);
        });
      }
    }

    // 返回剩余事件
    while (events.length > 0) {
      yield events.shift()!;
    }

    // 恢复原始回调
    this.onEvent = originalOnEvent;

    // 等待执行完成
    await runPromise;
  }

  /**
   * 根据优化策略调整执行计划
   */
  private async optimizePlan(
    plan: ExecutionPlan,
    strategy: string,
    evaluation: EvaluationResult
  ): Promise<ExecutionPlan> {
    switch (strategy) {
      case "retry_with_more_context":
        // 添加上下文收集节点
        return {
          ...plan,
          nodes: [
            {
              id: "context_gather",
              type: "llm",
              name: "Gather Context",
              description: `Gather more context for: ${evaluation.issues.join(", ")}`,
            },
            ...plan.nodes,
          ],
          edges: [
            { from: "context_gather", to: plan.nodes[0]?.id || "" },
            ...plan.edges,
          ],
        };

      case "decompose_task":
        // 让 planner 重新规划，提示需要更细粒度的分解
        return await this.planner.plan(
          `${plan.task} (Please break this down into smaller, more manageable steps)`,
          getCapabilitiesByIds(this.agent.capabilities),
          this.agent.tools.filter((t) => t.enabled).map((t) => t.tool_id)
        );

      default:
        return plan;
    }
  }

  /**
   * 计算执行统计信息
   */
  private calculateStats(
    traces: ExecutionTrace[],
    startTime: number,
    optimizationCount: number
  ): ExecutionStats {
    const totalDuration = Date.now() - startTime;
    const totalTokens = traces.reduce((sum, t) => sum + t.tokens_used, 0);

    // 计算并行效率
    const sequentialTime = traces.reduce((sum, t) => sum + t.duration_ms, 0);
    const parallelEfficiency =
      sequentialTime > 0 ? Math.min(1, sequentialTime / totalDuration) : 1;

    // 估算成本（简化计算）
    const totalCost = totalTokens * 0.00001;

    return {
      total_duration_ms: totalDuration,
      total_tokens: totalTokens,
      total_cost: totalCost,
      parallel_efficiency: parallelEfficiency,
      optimization_count: optimizationCount,
    };
  }

  /**
   * 构建 LLM 配置
   */
  private buildModelConfig(setting: AgentV2["model_config"]["planner"]): LLMConfig {
    return {
      provider: setting.provider,
      model: setting.model,
      temperature: setting.temperature,
      maxTokens: setting.max_tokens,
    };
  }

  /**
   * 发送执行事件
   */
  private emitEvent(event: ExecutionEvent): void {
    this.onEvent?.(event);
  }
}

/**
 * 创建 Agent 引擎实例
 */
export function createAgentEngine(agent: AgentV2, onEvent?: EventCallback): AgentEngine {
  return new AgentEngine(agent, onEvent);
}
