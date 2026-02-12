import type { LLMAdapter, LLMConfig, LLMResponse, Message, ModelInfo, StreamChunk } from "./types";
import { OpenAIAdapter } from "./adapters/openai";
import { AnthropicAdapter } from "./adapters/anthropic";

class ModelRouter {
  private adapters: Map<string, LLMAdapter> = new Map();

  constructor() {
    // Register default adapters
    this.register(new OpenAIAdapter());
    this.register(new AnthropicAdapter());
  }

  register(adapter: LLMAdapter) {
    this.adapters.set(adapter.provider, adapter);
  }

  getAdapter(provider: string): LLMAdapter | undefined {
    return this.adapters.get(provider);
  }

  async chat(messages: Message[], config: LLMConfig): Promise<LLMResponse> {
    const adapter = this.getAdapter(config.provider);
    if (!adapter) {
      throw new Error(`Unknown provider: ${config.provider}`);
    }
    return adapter.chat(messages, config);
  }

  async *chatStream(messages: Message[], config: LLMConfig): AsyncIterable<StreamChunk> {
    const adapter = this.getAdapter(config.provider);
    if (!adapter) {
      throw new Error(`Unknown provider: ${config.provider}`);
    }
    yield* adapter.chatStream(messages, config);
  }

  getModels(provider?: string): ModelInfo[] {
    if (provider) {
      const adapter = this.getAdapter(provider);
      return adapter?.getModels() || [];
    }

    const allModels: ModelInfo[] = [];
    for (const adapter of this.adapters.values()) {
      allModels.push(...adapter.getModels());
    }
    return allModels;
  }

  getProviders(): string[] {
    return Array.from(this.adapters.keys());
  }
}

// Singleton instance
export const modelRouter = new ModelRouter();
