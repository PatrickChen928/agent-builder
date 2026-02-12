export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: "builtin" | "custom" | "mcp";
  enabled: boolean;
  parameters: ToolParameter[];
  execute: (args: Record<string, unknown>) => Promise<ToolResult>;
}

export interface ToolParameter {
  name: string;
  type: "string" | "number" | "boolean" | "array" | "object";
  description: string;
  required: boolean;
  default?: unknown;
  enum?: string[];
}

export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResponse {
  toolCallId: string;
  result: ToolResult;
}

// Convert tool definition to AI SDK format
export function toAISDKTool(tool: ToolDefinition) {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const param of tool.parameters) {
    properties[param.name] = {
      type: param.type,
      description: param.description,
      ...(param.enum ? { enum: param.enum } : {}),
    };
    if (param.required) {
      required.push(param.name);
    }
  }

  return {
    description: tool.description,
    parameters: {
      type: "object",
      properties,
      required,
    },
  };
}
