import { LLMManager } from "../llm";
import type { LLMConfig } from "../llm/types";
import type { CapabilityModule } from "@/types/agent-v2";
import type { ExecutionPlan, PlanNode, PlanEdge } from "@/types/agent-v2";

/**
 * Planner - 任务规划器
 * 负责分析任务、分解子任务、构建执行计划
 */
export class Planner {
  private modelConfig: LLMConfig;

  constructor(modelConfig: LLMConfig) {
    this.modelConfig = modelConfig;
  }

  /**
   * 分析任务并生成执行计划
   */
  async plan(
    task: string,
    capabilities: CapabilityModule[],
    availableTools: string[]
  ): Promise<ExecutionPlan> {
    const capabilityDescriptions = capabilities
      .map((c) => `- ${c.name}: ${c.description}`)
      .join("\n");

    const toolDescriptions = availableTools.join(", ");

    const planPrompt = `You are a task planning AI. Analyze the given task and create an execution plan.

Available Capabilities:
${capabilityDescriptions}

Available Tools: ${toolDescriptions}

Task: ${task}

Create a step-by-step execution plan. For each step, specify:
1. A unique step ID (e.g., "step_1", "step_2")
2. The type of operation: "tool" (use a tool), "llm" (use language model), or "aggregator" (combine results)
3. A brief name for the step
4. A description of what this step does
5. Which tool to use (if type is "tool")
6. Dependencies: which steps must complete before this step

Output your plan as JSON in this format:
{
  "nodes": [
    {
      "id": "step_1",
      "type": "tool",
      "name": "Search Web",
      "description": "Search for relevant information",
      "tool_id": "web_search"
    }
  ],
  "edges": [
    { "from": "step_1", "to": "step_2" }
  ]
}

Important:
- Steps with no dependencies can run in parallel
- Use "aggregator" type when combining results from multiple steps
- Keep the plan simple and focused`;

    try {
      const response = await LLMManager.chat(
        [
          { role: "system", content: "You are a task planning assistant. Output only valid JSON." },
          { role: "user", content: planPrompt },
        ],
        this.modelConfig
      );

      // 解析 JSON 响应
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Failed to parse plan JSON");
      }

      const planData = JSON.parse(jsonMatch[0]);

      return {
        task,
        nodes: planData.nodes || [],
        edges: planData.edges || [],
      };
    } catch (error) {
      // 降级到简单的单步计划
      console.error("Planning failed, using fallback:", error);
      return this.createFallbackPlan(task);
    }
  }

  /**
   * 创建降级的简单计划
   */
  private createFallbackPlan(task: string): ExecutionPlan {
    return {
      task,
      nodes: [
        {
          id: "main",
          type: "llm",
          name: "Process Task",
          description: "Process the task using language model",
        },
      ],
      edges: [],
    };
  }

  /**
   * 验证执行计划的有效性
   */
  validatePlan(plan: ExecutionPlan): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const nodeIds = new Set(plan.nodes.map((n) => n.id));

    // 检查边引用的节点是否存在
    for (const edge of plan.edges) {
      if (!nodeIds.has(edge.from)) {
        errors.push(`Edge references non-existent node: ${edge.from}`);
      }
      if (!nodeIds.has(edge.to)) {
        errors.push(`Edge references non-existent node: ${edge.to}`);
      }
    }

    // 检查是否有循环依赖
    if (this.hasCycle(plan)) {
      errors.push("Plan contains circular dependencies");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * 检测计划中是否有循环依赖
   */
  private hasCycle(plan: ExecutionPlan): boolean {
    const visited = new Set<string>();
    const recStack = new Set<string>();

    const adjacency = new Map<string, string[]>();
    for (const node of plan.nodes) {
      adjacency.set(node.id, []);
    }
    for (const edge of plan.edges) {
      adjacency.get(edge.from)?.push(edge.to);
    }

    const dfs = (nodeId: string): boolean => {
      visited.add(nodeId);
      recStack.add(nodeId);

      for (const neighbor of adjacency.get(nodeId) || []) {
        if (!visited.has(neighbor)) {
          if (dfs(neighbor)) return true;
        } else if (recStack.has(neighbor)) {
          return true;
        }
      }

      recStack.delete(nodeId);
      return false;
    };

    for (const node of plan.nodes) {
      if (!visited.has(node.id)) {
        if (dfs(node.id)) return true;
      }
    }

    return false;
  }
}
