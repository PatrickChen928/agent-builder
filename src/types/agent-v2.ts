// ============================================
// 能力模块类型
// ============================================

export interface CapabilityModule {
  id: string;
  name: string;
  nameZh: string;
  icon: string;
  description: string;
  descriptionZh: string;
  category: "builtin" | "custom";

  // 内置 tools
  tools: {
    toolId: string;
    required: boolean;
  }[];

  // 推荐的 MCP 服务器
  recommendedMCP: string[];

  // 输入输出类型
  inputTypes: ("text" | "file" | "url" | "data" | "code")[];
  outputTypes: ("text" | "file" | "chart" | "code" | "data")[];

  // 与其他模块的关系
  synergies: string[]; // 配合好的模块
  conflicts: string[]; // 冲突的模块

  // 能力专属 prompt 片段
  promptFragment: string;
}

// ============================================
// Agent V2 类型
// ============================================

export interface AgentV2 {
  id: string;
  user_id: string;
  name: string;
  description?: string;

  // 选择的能力模块
  capabilities: string[];

  // 配置的 tools
  tools: AgentTool[];

  // MCP 连接
  mcp_connections: MCPConnectionConfig[];

  // 执行配置
  execution_config: ExecutionConfig;

  // 模型配置
  model_config: AgentModelConfig;

  // 元数据
  version: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AgentTool {
  tool_id: string;
  source: "builtin" | "mcp" | "custom";
  mcp_server_id?: string;
  enabled: boolean;
  config?: Record<string, unknown>;
}

export interface MCPConnectionConfig {
  server_id: string;
  credentials?: Record<string, string>;
}

export interface ExecutionConfig {
  max_parallel: number;
  quality_threshold: number;
  max_optimize_iterations: number;
  timeout_seconds: number;
}

export interface AgentModelConfig {
  planner: ModelSetting;
  executor: ModelSetting;
  evaluator: ModelSetting;
}

export interface ModelSetting {
  provider: string;
  model: string;
  temperature: number;
  max_tokens: number;
}

// ============================================
// 执行引擎类型
// ============================================

export interface ExecutionPlan {
  task: string;
  nodes: PlanNode[];
  edges: PlanEdge[];
}

export interface PlanNode {
  id: string;
  type: "planner" | "tool" | "llm" | "aggregator";
  name: string;
  description: string;
  tool_id?: string;
  input_schema?: Record<string, unknown>;
  output_schema?: Record<string, unknown>;
}

export interface PlanEdge {
  from: string;
  to: string;
  condition?: string;
}

export type ExecutionNodeStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "optimizing";

export interface ExecutionTrace {
  node_id: string;
  status: ExecutionNodeStatus;
  started_at?: string;
  completed_at?: string;
  input: unknown;
  output: unknown;
  tool_used?: string;
  tokens_used: number;
  duration_ms: number;
  error?: string;
  optimizations?: OptimizationRecord[];
}

export interface OptimizationRecord {
  iteration: number;
  reason: string;
  strategy: string;
  improvement: string;
}

export interface ExecutionV2 {
  id: string;
  agent_id: string;
  user_id: string;
  task: string;
  plan: ExecutionPlan;
  trace: ExecutionTrace[];
  result: unknown;
  status: "planning" | "executing" | "evaluating" | "optimizing" | "completed" | "failed";
  stats: ExecutionStats;
  created_at: string;
  completed_at?: string;
}

export interface ExecutionStats {
  total_duration_ms: number;
  total_tokens: number;
  total_cost: number;
  parallel_efficiency: number;
  optimization_count: number;
}

// ============================================
// MCP 类型
// ============================================

export interface MCPServer {
  id: string;
  name: string;
  nameZh: string;
  description: string;
  descriptionZh: string;
  type: "preset" | "custom";
  icon: string;

  transport: {
    type: "stdio" | "sse" | "websocket";
    command?: string;
    url?: string;
    args?: string[];
    env?: Record<string, string>;
  };

  // 需要的凭证字段
  required_credentials: {
    key: string;
    label: string;
    type: "text" | "password";
    placeholder?: string;
  }[];

  // 发现的 tools（运行时填充）
  discovered_tools?: MCPTool[];

  status?: "connected" | "disconnected" | "error";
}

export interface MCPTool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

// ============================================
// 实时可视化事件类型
// ============================================

export type ExecutionEvent =
  | { type: "plan_created"; plan: ExecutionPlan }
  | { type: "node_started"; node_id: string }
  | { type: "node_progress"; node_id: string; progress: number; message?: string }
  | { type: "node_completed"; node_id: string; output: unknown; duration_ms: number }
  | { type: "node_failed"; node_id: string; error: string }
  | { type: "optimization_started"; node_id: string; reason: string }
  | { type: "optimization_completed"; node_id: string; improvement: string }
  | { type: "execution_completed"; result: unknown; stats: ExecutionStats }
  | { type: "execution_failed"; error: string };
