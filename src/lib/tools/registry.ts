import type { ToolDefinition, ToolCall, ToolResult, ToolResponse } from "./types";
import { builtinTools } from "./builtin";

class ToolRegistry {
  private tools: Map<string, ToolDefinition> = new Map();

  constructor() {
    // Register all built-in tools
    for (const tool of builtinTools) {
      this.register(tool);
    }
  }

  register(tool: ToolDefinition): void {
    this.tools.set(tool.id, tool);
  }

  unregister(toolId: string): boolean {
    return this.tools.delete(toolId);
  }

  get(toolId: string): ToolDefinition | undefined {
    return this.tools.get(toolId);
  }

  getAll(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  getEnabled(): ToolDefinition[] {
    return this.getAll().filter((tool) => tool.enabled);
  }

  getByCategory(category: ToolDefinition["category"]): ToolDefinition[] {
    return this.getAll().filter((tool) => tool.category === category);
  }

  setEnabled(toolId: string, enabled: boolean): boolean {
    const tool = this.tools.get(toolId);
    if (tool) {
      tool.enabled = enabled;
      return true;
    }
    return false;
  }

  async execute(toolCall: ToolCall): Promise<ToolResponse> {
    const tool = this.tools.get(toolCall.name);
    if (!tool) {
      return {
        toolCallId: toolCall.id,
        result: {
          success: false,
          error: `Tool not found: ${toolCall.name}`,
        },
      };
    }

    if (!tool.enabled) {
      return {
        toolCallId: toolCall.id,
        result: {
          success: false,
          error: `Tool is disabled: ${toolCall.name}`,
        },
      };
    }

    try {
      const result = await tool.execute(toolCall.arguments);
      return {
        toolCallId: toolCall.id,
        result,
      };
    } catch (error) {
      return {
        toolCallId: toolCall.id,
        result: {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error occurred",
        },
      };
    }
  }

  async executeMany(toolCalls: ToolCall[]): Promise<ToolResponse[]> {
    return Promise.all(toolCalls.map((call) => this.execute(call)));
  }

  // Get tools in AI SDK format for function calling
  getToolsForAI(toolIds?: string[]): Record<string, { description: string; parameters: unknown }> {
    const tools: Record<string, { description: string; parameters: unknown }> = {};
    const enabledTools = toolIds
      ? this.getEnabled().filter((t) => toolIds.includes(t.id))
      : this.getEnabled();

    for (const tool of enabledTools) {
      const properties: Record<string, unknown> = {};
      const required: string[] = [];

      for (const param of tool.parameters) {
        properties[param.name] = {
          type: param.type,
          description: param.description,
          ...(param.enum ? { enum: param.enum } : {}),
          ...(param.default !== undefined ? { default: param.default } : {}),
        };
        if (param.required) {
          required.push(param.name);
        }
      }

      tools[tool.id] = {
        description: tool.description,
        parameters: {
          type: "object",
          properties,
          required,
        },
      };
    }

    return tools;
  }
}

// Singleton instance
let registryInstance: ToolRegistry | null = null;

export function getToolRegistry(): ToolRegistry {
  if (!registryInstance) {
    registryInstance = new ToolRegistry();
  }
  return registryInstance;
}

export { ToolRegistry };
