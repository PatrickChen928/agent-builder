import { LLMManager } from "../llm";
import type { LLMConfig, Message, LLMResponse, StreamChunk } from "../llm/types";

export interface ExecutionContext {
  agentId: string;
  userId: string;
  systemPrompt: string;
  modelConfig: LLMConfig;
  reflectionEnabled?: boolean;
  reflectionDepth?: number;
}

export interface ExecutionResult {
  response: LLMResponse;
  reflections?: ReflectionStep[];
  totalTokens: number;
  cost: number;
}

export interface ReflectionStep {
  iteration: number;
  thought: string;
  critique: string;
  improved: boolean;
}

export class ExecutionEngine {
  async execute(
    messages: Message[],
    context: ExecutionContext
  ): Promise<ExecutionResult> {
    const { systemPrompt, modelConfig, reflectionEnabled, reflectionDepth = 1 } = context;

    // Build messages with system prompt
    const fullMessages: Message[] = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    let response = await LLMManager.chat(fullMessages, modelConfig);
    let reflections: ReflectionStep[] = [];
    let totalTokens = response.usage.totalTokens;

    // Run reflection loop if enabled
    if (reflectionEnabled && reflectionDepth > 0) {
      const reflectionResult = await this.runReflection(
        fullMessages,
        response,
        modelConfig,
        reflectionDepth
      );
      response = reflectionResult.finalResponse;
      reflections = reflectionResult.steps;
      totalTokens += reflectionResult.additionalTokens;
    }

    // Calculate cost based on model pricing
    const cost = this.calculateCost(modelConfig.provider, modelConfig.model, totalTokens);

    return {
      response,
      reflections,
      totalTokens,
      cost,
    };
  }

  async *executeStream(
    messages: Message[],
    context: ExecutionContext
  ): AsyncIterable<StreamChunk> {
    const { systemPrompt, modelConfig } = context;

    // Build messages with system prompt
    const fullMessages: Message[] = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    yield* LLMManager.chatStream(fullMessages, modelConfig);
  }

  private async runReflection(
    messages: Message[],
    initialResponse: LLMResponse,
    config: LLMConfig,
    maxIterations: number
  ): Promise<{
    finalResponse: LLMResponse;
    steps: ReflectionStep[];
    additionalTokens: number;
  }> {
    const steps: ReflectionStep[] = [];
    let currentResponse = initialResponse;
    let additionalTokens = 0;

    for (let i = 0; i < maxIterations; i++) {
      // Generate self-critique
      const critiqueMessages: Message[] = [
        ...messages,
        { role: "assistant", content: currentResponse.content },
        {
          role: "user",
          content: `Please critically evaluate your previous response. Consider:
1. Accuracy and correctness
2. Completeness - did you address all aspects?
3. Clarity and helpfulness
4. Any potential improvements

If your response is satisfactory, respond with "APPROVED".
If it needs improvement, explain what should be changed and provide an improved response.`,
        },
      ];

      const critiqueResponse = await LLMManager.chat(critiqueMessages, config);
      additionalTokens += critiqueResponse.usage.totalTokens;

      const critique = critiqueResponse.content;
      const approved = critique.toUpperCase().includes("APPROVED");

      steps.push({
        iteration: i + 1,
        thought: `Evaluating response quality...`,
        critique: critique.substring(0, 500),
        improved: !approved,
      });

      if (approved) {
        break;
      }

      // Generate improved response
      const improveMessages: Message[] = [
        ...messages,
        { role: "assistant", content: currentResponse.content },
        { role: "user", content: critique },
        {
          role: "user",
          content: "Based on this feedback, please provide an improved response to the original question.",
        },
      ];

      currentResponse = await LLMManager.chat(improveMessages, config);
      additionalTokens += currentResponse.usage.totalTokens;
    }

    return {
      finalResponse: currentResponse,
      steps,
      additionalTokens,
    };
  }

  private calculateCost(
    provider: string,
    model: string,
    tokens: number
  ): number {
    // Simplified cost calculation - in production, use actual pricing
    const pricing: Record<string, Record<string, number>> = {
      openai: {
        "gpt-4o": 0.005,
        "gpt-4o-mini": 0.0003,
        "gpt-4-turbo": 0.02,
        "gpt-3.5-turbo": 0.001,
      },
      anthropic: {
        "claude-3-5-sonnet-latest": 0.009,
        "claude-3-opus-latest": 0.045,
        "claude-3-haiku-20240307": 0.00075,
      },
      ollama: {},
    };

    const modelPricing = pricing[provider]?.[model] || 0;
    return (tokens / 1000) * modelPricing;
  }
}

// Singleton instance
let engineInstance: ExecutionEngine | null = null;

export function getExecutionEngine(): ExecutionEngine {
  if (!engineInstance) {
    engineInstance = new ExecutionEngine();
  }
  return engineInstance;
}
