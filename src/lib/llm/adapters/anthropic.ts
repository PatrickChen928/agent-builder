import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText, streamText } from "ai";
import type { LLMAdapter, LLMConfig, LLMResponse, Message, ModelInfo, StreamChunk } from "../types";

type AIMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | Array<{ type: string; toolCallId?: string; result?: unknown }>;
};

export class AnthropicAdapter implements LLMAdapter {
  provider = "anthropic";

  private getClient(config: LLMConfig) {
    return createAnthropic({
      apiKey: config.apiKey || process.env.ANTHROPIC_API_KEY,
      baseURL: config.baseUrl || 'https://anyrouter.top',
    });
  }

  private convertMessages(messages: Message[]): AIMessage[] {
    return messages.map((msg) => {
      if (msg.role === "tool") {
        return {
          role: "tool" as const,
          content: [
            {
              type: "tool-result" as const,
              toolCallId: msg.toolResults?.[0]?.toolCallId || "",
              result: msg.toolResults?.[0]?.result,
            },
          ],
        };
      }
      return {
        role: msg.role as "system" | "user" | "assistant",
        content: msg.content,
      };
    });
  }

  async chat(messages: Message[], config: LLMConfig): Promise<LLMResponse> {
    const anthropic = this.getClient(config);

    const result = await generateText({
      model: anthropic(config.model),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      messages: this.convertMessages(messages) as any,
      temperature: config.temperature,
      maxOutputTokens: config.maxTokens || 4096,
      topP: config.topP,
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const toolCalls = (result.toolCalls as any[])?.map((tc: any) => ({
      id: tc.toolCallId,
      name: tc.toolName,
      arguments: tc.args as Record<string, unknown>,
    }));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const usage = result.usage as any;
    return {
      content: result.text,
      toolCalls,
      usage: {
        promptTokens: usage?.promptTokens || 0,
        completionTokens: usage?.completionTokens || 0,
        totalTokens: usage?.totalTokens || 0,
      },
      finishReason: result.finishReason === "tool-calls" ? "tool_calls" : "stop",
    };
  }

  async *chatStream(messages: Message[], config: LLMConfig): AsyncIterable<StreamChunk> {
    const anthropic = this.getClient(config);

    const result = streamText({
      model: anthropic(config.model),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      messages: this.convertMessages(messages) as any,
      temperature: config.temperature,
      maxOutputTokens: config.maxTokens || 4096,
      topP: config.topP,
    });

    for await (const chunk of result.textStream) {
      yield {
        type: "text",
        content: chunk,
      };
    }

    yield { type: "done" };
  }

  supports(feature: "tools" | "vision" | "json_mode"): boolean {
    return ["tools", "vision"].includes(feature);
  }

  getModels(): ModelInfo[] {
    return [
      {
        id: "claude-3-5-sonnet-latest",
        name: "Claude 3.5 Sonnet",
        contextLength: 200000,
        supportsTools: true,
        supportsVision: true,
        inputPricePerMillion: 3,
        outputPricePerMillion: 15,
      },
      {
        id: "claude-3-opus-latest",
        name: "Claude 3 Opus",
        contextLength: 200000,
        supportsTools: true,
        supportsVision: true,
        inputPricePerMillion: 15,
        outputPricePerMillion: 75,
      },
      {
        id: "claude-3-haiku-20240307",
        name: "Claude 3 Haiku",
        contextLength: 200000,
        supportsTools: true,
        supportsVision: true,
        inputPricePerMillion: 0.25,
        outputPricePerMillion: 1.25,
      },
    ];
  }
}
