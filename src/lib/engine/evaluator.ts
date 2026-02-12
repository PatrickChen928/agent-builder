import { LLMManager } from "../llm";
import type { LLMConfig } from "../llm/types";
import type { ExecutionTrace } from "@/types/agent-v2";

export interface EvaluationResult {
  satisfied: boolean;
  score: number; // 0-1
  issues: string[];
  suggestions: string[];
}

export type OptimizationStrategy =
  | "retry_with_more_context"
  | "switch_tool"
  | "decompose_task"
  | "ask_clarification";

/**
 * Evaluator - 质量评估器
 * 负责评估输出质量、决定是否需要优化
 */
export class Evaluator {
  private modelConfig: LLMConfig;
  private qualityThreshold: number;

  constructor(modelConfig: LLMConfig, qualityThreshold: number = 0.8) {
    this.modelConfig = modelConfig;
    this.qualityThreshold = qualityThreshold;
  }

  /**
   * 评估执行结果的质量
   */
  async evaluate(
    task: string,
    result: unknown,
    traces: ExecutionTrace[]
  ): Promise<EvaluationResult> {
    const evaluationPrompt = `You are a quality evaluator. Evaluate the following task execution result.

Original Task: ${task}

Result:
${JSON.stringify(result, null, 2)}

Execution Summary:
- Total steps: ${traces.length}
- Completed steps: ${traces.filter((t) => t.status === "completed").length}
- Failed steps: ${traces.filter((t) => t.status === "failed").length}

Evaluate the result based on:
1. Completeness: Does it fully address the task?
2. Accuracy: Is the information correct?
3. Clarity: Is the output clear and well-organized?
4. Relevance: Is all content relevant to the task?

Output your evaluation as JSON:
{
  "score": 0.85,
  "issues": ["Issue 1", "Issue 2"],
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}

Score should be between 0 and 1. List any issues found and suggestions for improvement.`;

    try {
      const response = await LLMManager.chat(
        [
          { role: "system", content: "You are a quality evaluation assistant. Output only valid JSON." },
          { role: "user", content: evaluationPrompt },
        ],
        this.modelConfig
      );

      // 解析 JSON 响应
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        // 降级到默认评估
        return this.defaultEvaluation(traces);
      }

      const evalData = JSON.parse(jsonMatch[0]);
      const score = Math.max(0, Math.min(1, evalData.score || 0.5));

      return {
        satisfied: score >= this.qualityThreshold,
        score,
        issues: evalData.issues || [],
        suggestions: evalData.suggestions || [],
      };
    } catch (error) {
      console.error("Evaluation failed:", error);
      return this.defaultEvaluation(traces);
    }
  }

  /**
   * 默认评估（当 LLM 评估失败时）
   */
  private defaultEvaluation(traces: ExecutionTrace[]): EvaluationResult {
    const completedCount = traces.filter((t) => t.status === "completed").length;
    const totalCount = traces.length;
    const score = totalCount > 0 ? completedCount / totalCount : 0;

    return {
      satisfied: score >= this.qualityThreshold,
      score,
      issues: score < this.qualityThreshold ? ["Some steps failed to complete"] : [],
      suggestions: [],
    };
  }

  /**
   * 确定优化策略
   */
  async determineOptimizationStrategy(
    task: string,
    result: unknown,
    evaluation: EvaluationResult
  ): Promise<OptimizationStrategy> {
    // 简单的策略选择逻辑
    if (evaluation.issues.some((i) => i.toLowerCase().includes("incomplete"))) {
      return "retry_with_more_context";
    }
    if (evaluation.issues.some((i) => i.toLowerCase().includes("unclear"))) {
      return "ask_clarification";
    }
    if (evaluation.issues.some((i) => i.toLowerCase().includes("complex"))) {
      return "decompose_task";
    }
    return "retry_with_more_context";
  }

  /**
   * 快速检查是否需要评估（基于简单规则）
   */
  quickCheck(result: unknown, traces: ExecutionTrace[]): boolean {
    // 如果有任何步骤失败，需要评估
    if (traces.some((t) => t.status === "failed")) {
      return false;
    }

    // 如果结果为空，需要评估
    if (!result) {
      return false;
    }

    // 如果结果太短，可能不完整
    const resultStr = typeof result === "string" ? result : JSON.stringify(result);
    if (resultStr.length < 50) {
      return false;
    }

    return true;
  }
}
