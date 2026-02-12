import { createOpenAI } from "@ai-sdk/openai";
import { generateText, streamText } from "ai";
import type { LLMAdapter, LLMConfig, LLMResponse, Message, ModelInfo, StreamChunk } from "../types";

type AIMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | Array<{ type: string; toolCallId?: string; result?: unknown }>;
};

export class OpenAIAdapter implements LLMAdapter {
  provider = "openai";

  private getClient(config: LLMConfig) {
    return createOpenAI({
      apiKey: config.apiKey || process.env.OPENAI_API_KEY,
      baseURL: config.baseUrl,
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
    const openai = this.getClient(config);

    const result = await generateText({
      model: openai(config.model),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      messages: this.convertMessages(messages) as any,
      temperature: config.temperature,
      maxOutputTokens: config.maxTokens,
      topP: config.topP,
      frequencyPenalty: config.frequencyPenalty,
      presencePenalty: config.presencePenalty,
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
    const openai = this.getClient(config);

    const result = streamText({
      model: openai(config.model),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      messages: this.convertMessages(messages) as any,
      temperature: config.temperature,
      maxOutputTokens: config.maxTokens,
      topP: config.topP,
      frequencyPenalty: config.frequencyPenalty,
      presencePenalty: config.presencePenalty,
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
    return ["tools", "vision", "json_mode"].includes(feature);
  }

  getModels(): ModelInfo[] {
    return [
      {
        id: "gpt-4o",
        name: "GPT-4o",
        contextLength: 128000,
        supportsTools: true,
        supportsVision: true,
        inputPricePerMillion: 2.5,
        outputPricePerMillion: 10,
      },
      {
        id: "gpt-4o-mini",
        name: "GPT-4o Mini",
        contextLength: 128000,
        supportsTools: true,
        supportsVision: true,
        inputPricePerMillion: 0.15,
        outputPricePerMillion: 0.6,
      },
      {
        id: "gpt-4-turbo",
        name: "GPT-4 Turbo",
        contextLength: 128000,
        supportsTools: true,
        supportsVision: true,
        inputPricePerMillion: 10,
        outputPricePerMillion: 30,
      },
      {
        id: "gpt-3.5-turbo",
        name: "GPT-3.5 Turbo",
        contextLength: 16385,
        supportsTools: true,
        supportsVision: false,
        inputPricePerMillion: 0.5,
        outputPricePerMillion: 1.5,
      },
    ];
  }
}
