export interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  toolCallId: string;
  result: unknown;
  error?: string;
}

export interface LLMConfig {
  provider: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  apiKey?: string;
  baseUrl?: string;
}

export interface LLMResponse {
  content: string;
  toolCalls?: ToolCall[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason: "stop" | "tool_calls" | "length" | "error";
}

export interface StreamChunk {
  type: "text" | "tool_call" | "done" | "error";
  content?: string;
  toolCall?: Partial<ToolCall>;
  error?: string;
}

export interface LLMAdapter {
  provider: string;

  // Core methods
  chat(messages: Message[], config: LLMConfig): Promise<LLMResponse>;
  chatStream(messages: Message[], config: LLMConfig): AsyncIterable<StreamChunk>;

  // Capability queries
  supports(feature: "tools" | "vision" | "json_mode"): boolean;
  getModels(): ModelInfo[];
}

export interface ModelInfo {
  id: string;
  name: string;
  contextLength: number;
  supportsTools: boolean;
  supportsVision: boolean;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
}
