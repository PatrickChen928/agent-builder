import type { ToolDefinition, ToolResult } from "./types";

// Calculator Tool
export const calculatorTool: ToolDefinition = {
  id: "calculator",
  name: "Calculator",
  description: "Perform mathematical calculations. Supports basic arithmetic operations.",
  category: "builtin",
  enabled: true,
  parameters: [
    {
      name: "expression",
      type: "string",
      description: "Mathematical expression to evaluate (e.g., '2 + 2', '10 * 5', 'Math.sqrt(16)')",
      required: true,
    },
  ],
  execute: async (args): Promise<ToolResult> => {
    try {
      const expression = args.expression as string;
      // Safe evaluation using Function constructor with Math context
      const safeExpression = expression.replace(/[^0-9+\-*/().%\s]|Math\.\w+/g, (match) => {
        if (match.startsWith("Math.")) return match;
        return "";
      });
      const result = new Function("Math", `return ${safeExpression}`)(Math);
      return { success: true, data: result };
    } catch (error) {
      return {
        success: false,
        error: `Failed to calculate: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  },
};

// Current Time Tool
export const currentTimeTool: ToolDefinition = {
  id: "current_time",
  name: "Current Time",
  description: "Get the current date and time in various formats.",
  category: "builtin",
  enabled: true,
  parameters: [
    {
      name: "timezone",
      type: "string",
      description: "Timezone (e.g., 'UTC', 'America/New_York', 'Asia/Tokyo')",
      required: false,
      default: "UTC",
    },
    {
      name: "format",
      type: "string",
      description: "Output format",
      required: false,
      default: "full",
      enum: ["full", "date", "time", "iso"],
    },
  ],
  execute: async (args): Promise<ToolResult> => {
    try {
      const timezone = (args.timezone as string) || "UTC";
      const format = (args.format as string) || "full";
      const now = new Date();

      let result: string;
      const options: Intl.DateTimeFormatOptions = { timeZone: timezone };

      switch (format) {
        case "date":
          options.dateStyle = "full";
          result = now.toLocaleDateString("en-US", options);
          break;
        case "time":
          options.timeStyle = "long";
          result = now.toLocaleTimeString("en-US", options);
          break;
        case "iso":
          result = now.toISOString();
          break;
        default:
          options.dateStyle = "full";
          options.timeStyle = "long";
          result = now.toLocaleString("en-US", options);
      }

      return { success: true, data: { datetime: result, timezone } };
    } catch (error) {
      return {
        success: false,
        error: `Failed to get time: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  },
};

// Random Number Generator Tool
export const randomNumberTool: ToolDefinition = {
  id: "random_number",
  name: "Random Number",
  description: "Generate a random number within a specified range.",
  category: "builtin",
  enabled: true,
  parameters: [
    {
      name: "min",
      type: "number",
      description: "Minimum value (inclusive)",
      required: false,
      default: 0,
    },
    {
      name: "max",
      type: "number",
      description: "Maximum value (inclusive)",
      required: false,
      default: 100,
    },
    {
      name: "integer",
      type: "boolean",
      description: "Whether to return an integer",
      required: false,
      default: true,
    },
  ],
  execute: async (args): Promise<ToolResult> => {
    try {
      const min = (args.min as number) ?? 0;
      const max = (args.max as number) ?? 100;
      const integer = (args.integer as boolean) ?? true;

      const random = Math.random() * (max - min) + min;
      const result = integer ? Math.floor(random) : random;

      return { success: true, data: result };
    } catch (error) {
      return {
        success: false,
        error: `Failed to generate random number: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  },
};

// JSON Parser Tool
export const jsonParserTool: ToolDefinition = {
  id: "json_parser",
  name: "JSON Parser",
  description: "Parse JSON string or stringify an object.",
  category: "builtin",
  enabled: true,
  parameters: [
    {
      name: "input",
      type: "string",
      description: "JSON string to parse or object to stringify",
      required: true,
    },
    {
      name: "operation",
      type: "string",
      description: "Operation to perform",
      required: false,
      default: "parse",
      enum: ["parse", "stringify", "validate"],
    },
  ],
  execute: async (args): Promise<ToolResult> => {
    try {
      const input = args.input as string;
      const operation = (args.operation as string) || "parse";

      switch (operation) {
        case "parse":
          return { success: true, data: JSON.parse(input) };
        case "stringify":
          return { success: true, data: JSON.stringify(JSON.parse(input), null, 2) };
        case "validate":
          JSON.parse(input);
          return { success: true, data: { valid: true } };
        default:
          return { success: false, error: "Unknown operation" };
      }
    } catch (error) {
      return {
        success: false,
        error: `JSON operation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  },
};

// Text Utilities Tool
export const textUtilsTool: ToolDefinition = {
  id: "text_utils",
  name: "Text Utilities",
  description: "Perform various text operations like word count, character count, etc.",
  category: "builtin",
  enabled: true,
  parameters: [
    {
      name: "text",
      type: "string",
      description: "Text to process",
      required: true,
    },
    {
      name: "operation",
      type: "string",
      description: "Operation to perform",
      required: true,
      enum: ["word_count", "char_count", "uppercase", "lowercase", "reverse", "summary"],
    },
  ],
  execute: async (args): Promise<ToolResult> => {
    try {
      const text = args.text as string;
      const operation = args.operation as string;

      switch (operation) {
        case "word_count":
          return { success: true, data: { words: text.split(/\s+/).filter(Boolean).length } };
        case "char_count":
          return {
            success: true,
            data: { characters: text.length, withoutSpaces: text.replace(/\s/g, "").length },
          };
        case "uppercase":
          return { success: true, data: text.toUpperCase() };
        case "lowercase":
          return { success: true, data: text.toLowerCase() };
        case "reverse":
          return { success: true, data: text.split("").reverse().join("") };
        case "summary":
          const words = text.split(/\s+/).filter(Boolean);
          return {
            success: true,
            data: {
              words: words.length,
              characters: text.length,
              sentences: text.split(/[.!?]+/).filter(Boolean).length,
              paragraphs: text.split(/\n\n+/).filter(Boolean).length,
            },
          };
        default:
          return { success: false, error: "Unknown operation" };
      }
    } catch (error) {
      return {
        success: false,
        error: `Text operation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  },
};

// Export all built-in tools
export const builtinTools: ToolDefinition[] = [
  calculatorTool,
  currentTimeTool,
  randomNumberTool,
  jsonParserTool,
  textUtilsTool,
];
