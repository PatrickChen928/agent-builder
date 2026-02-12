# Agent Builder 设计文档

> 创建时间：2025-02-12
> 技术栈：Next.js + Supabase
> 阶段：Phase 1 MVP

---

## 1. 项目概述

### 1.1 目标
构建一个通用型 Agent Builder 平台，支持用户通过可视化界面和代码扩展两种方式创建 AI Agent。

### 1.2 核心特性
- **混合模式**：可视化界面 + 代码扩展，兼顾易用性和灵活性
- **通用型 Agent**：支持对话、任务执行、多步推理等多种场景
- **反思机制**：执行后自检、多轮迭代、元认知记录
- **自动优化**：基于运行数据持续优化 Prompt、工具选择、参数配置
- **模型无关**：抽象 LLM 层，支持接入任意兼容 API 的模型
- **工具生态**：内置工具 + 插件系统 + MCP 协议支持

### 1.3 分阶段计划

| 阶段 | 内容 | 状态 |
|------|------|------|
| Phase 1 | MVP 核心功能 | 计划中 |
| Phase 2 | 可视化构建器 + 完整工具系统 | 待定 |
| Phase 3 | Agent 市场 + 高级优化 | 待定 |

---

## 2. 系统架构

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Agent    │  │ Prompt   │  │ 执行     │  │ 设置     │    │
│  │ Builder  │  │ Editor   │  │ Monitor  │  │ Center   │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
├─────────────────────────────────────────────────────────────┤
│                    API Layer (Next.js API Routes)            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Agent    │  │ Execute  │  │ Model    │  │ Tool     │    │
│  │ CRUD     │  │ Engine   │  │ Router   │  │ Registry │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
├─────────────────────────────────────────────────────────────┤
│                      Core Services                           │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐   │
│  │ LLM Adapter   │  │ Reflection    │  │ Optimizer     │   │
│  │ (多模型抽象)   │  │ Engine        │  │ Engine        │   │
│  └───────────────┘  └───────────────┘  └───────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                      Data Layer (Supabase)                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Auth     │  │ Postgres │  │ Realtime │  │ Storage  │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
└─────────────────────────────────────────────────────────────┘
```

**核心分层：**
- **Frontend**：Next.js App Router，React 组件化 UI
- **API Layer**：Next.js Route Handlers，处理业务逻辑
- **Core Services**：核心引擎，LLM 抽象、反思、优化
- **Data Layer**：Supabase 全家桶 + 可扩展（如向量数据库）

---

## 3. 数据模型

```sql
-- 用户表（Supabase Auth 自动管理，扩展 profile）
profiles
├── id (uuid, FK to auth.users)
├── display_name
├── avatar_url
├── api_keys (jsonb, 加密存储各模型的 key)
└── settings (jsonb, 用户偏好)

-- Agent 配置表
agents
├── id (uuid)
├── user_id (FK)
├── name
├── description
├── system_prompt (text, 系统提示词)
├── model_config (jsonb) -- {provider, model, temperature, max_tokens...}
├── tools (jsonb[]) -- 启用的工具列表
├── reflection_config (jsonb) -- 反思策略配置
├── optimization_config (jsonb) -- 自动优化配置
├── is_public (boolean) -- 是否公开到市场
├── version (int) -- 版本号
└── created_at, updated_at

-- Prompt 模板表
prompt_templates
├── id (uuid)
├── user_id (FK)
├── agent_id (FK, nullable, 可独立存在)
├── name
├── content (text)
├── variables (jsonb[]) -- 模板变量定义
├── version (int)
└── created_at, updated_at

-- 执行记录表
executions
├── id (uuid)
├── agent_id (FK)
├── user_id (FK)
├── input (text)
├── output (text)
├── status (enum: pending, running, completed, failed)
├── steps (jsonb[]) -- 详细执行步骤
├── reflection_log (jsonb) -- 反思过程记录
├── metrics (jsonb) -- {tokens, latency, cost...}
├── feedback (int, nullable) -- 用户评分 1-5
└── created_at, completed_at

-- 工具注册表
tools
├── id (uuid)
├── user_id (FK, nullable, 系统内置为 null)
├── name
├── description
├── type (enum: builtin, plugin, mcp)
├── config (jsonb) -- 工具配置/schema
├── endpoint (text, nullable) -- MCP/外部端点
└── is_public (boolean)

-- 使用统计聚合表
usage_stats_daily
├── id (uuid)
├── user_id (FK)
├── agent_id (FK, nullable)
├── date (date)
├── metrics (jsonb)
│   ├── total_executions
│   ├── successful_executions
│   ├── failed_executions
│   ├── total_tokens
│   ├── prompt_tokens
│   ├── completion_tokens
│   ├── total_cost_usd
│   ├── avg_latency_ms
│   ├── avg_quality_score
│   └── user_ratings (jsonb)
└── created_at
```

---

## 4. LLM 抽象层

```typescript
// 统一的消息格式
interface Message {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  toolCalls?: ToolCall[]
  toolResults?: ToolResult[]
}

// LLM 提供商适配器接口
interface LLMAdapter {
  provider: string

  // 核心方法
  chat(messages: Message[], config: ModelConfig): Promise<Response>
  chatStream(messages: Message[], config: ModelConfig): AsyncIterable<Chunk>

  // 能力查询
  supports(feature: 'tools' | 'vision' | 'json_mode'): boolean
  getModels(): Model[]
}

// 模型路由器
class ModelRouter {
  private adapters: Map<string, LLMAdapter>

  async route(agentConfig: AgentConfig, messages: Message[]) {
    const adapter = this.adapters.get(agentConfig.model.provider)
    return adapter.chat(messages, agentConfig.model)
  }
}
```

**支持的模型提供商（初期）：**

| Provider | 模型 | 特点 |
|----------|------|------|
| OpenAI | GPT-4o, GPT-4-turbo | 全能，工具调用强 |
| Anthropic | Claude 3.5/Opus | 长上下文，推理强 |
| Ollama | Llama, Mistral | 本地部署，隐私 |
| 自定义 | 任意 OpenAI 兼容 API | 灵活扩展 |

---

## 5. 反思机制

```typescript
class ReflectionEngine {

  // 1. 执行后自检
  async selfCheck(execution: Execution): Promise<CheckResult> {
    const prompt = `
      任务: ${execution.input}
      输出: ${execution.output}

      请评估这个输出:
      1. 是否完整回答了问题？
      2. 是否有事实错误？
      3. 是否有逻辑漏洞？
      4. 质量评分 (1-10)

      返回 JSON: {complete, accurate, logical, score, issues[]}
    `
    return await this.llm.chat(prompt)
  }

  // 2. 迭代优化循环
  async iterativeRefine(
    input: string,
    maxIterations: number = 3,
    threshold: number = 8
  ): Promise<RefinedOutput> {
    let output = await this.agent.execute(input)
    let iteration = 0

    while (iteration < maxIterations) {
      const check = await this.selfCheck(output)
      if (check.score >= threshold) break

      output = await this.agent.execute(input, {
        previousOutput: output,
        issues: check.issues,
        instruction: "请根据以上问题改进你的回答"
      })
      iteration++
    }

    return { output, iterations: iteration, finalScore: check.score }
  }

  // 3. 元认知记录
  recordReasoning(step: ExecutionStep): ReasoningTrace {
    return {
      stepId: step.id,
      thought: step.thought,
      action: step.action,
      observation: step.result,
      confidence: step.confidence,
      alternatives: step.alternatives
    }
  }
}
```

**反思策略配置：**
```typescript
interface ReflectionConfig {
  enabled: boolean
  mode: 'auto' | 'on_failure' | 'always'
  maxIterations: number
  qualityThreshold: number
  checkAspects: string[]
  recordTrace: boolean
}
```

---

## 6. 自动优化引擎

```typescript
class OptimizerEngine {

  // 1. Prompt 优化
  async optimizePrompt(agentId: string): Promise<OptimizedPrompt>

  // 2. 工具选择优化
  async optimizeToolSelection(agentId: string): Promise<ToolRecommendation>

  // 3. 参数调优 (A/B 测试)
  async runParameterExperiment(agentId: string): Promise<ExperimentResult>

  // 4. 全链路优化报告
  async generateOptimizationReport(agentId: string): Promise<Report>
}
```

**优化触发方式：**
| 方式 | 说明 |
|------|------|
| 手动触发 | 用户点击"优化建议"按钮 |
| 定时任务 | 每周自动分析并生成报告 |
| 阈值触发 | 当质量分数连续下降时自动触发 |

**安全机制：**
- 重大改动需用户确认后才应用
- 保留历史版本，支持一键回滚
- 灰度发布：新配置先对 10% 流量生效

---

## 7. 工具系统

```typescript
// 统一的工具接口
interface Tool {
  name: string
  description: string
  parameters: JSONSchema
  execute(params: any): Promise<ToolResult>
}

// 工具注册中心
class ToolRegistry {
  private builtins: Map<string, Tool>
  private plugins: Map<string, Tool>
  private mcpClients: Map<string, MCPClient>

  getToolsForAgent(agentConfig: AgentConfig): Tool[]
  async executeTool(name: string, params: any): Promise<ToolResult>
}
```

**内置工具（Phase 1）：**
- `web_search` - 搜索互联网
- `web_fetch` - 获取网页内容
- `code_interpreter` - 执行 Python 代码（沙箱）
- `json_processor` - 解析和转换 JSON
- `file_reader` - 读取用户上传的文件
- `file_writer` - 生成文件供下载

**插件系统（Phase 2）：**
- HTTP 端点调用
- JavaScript 沙箱执行
- MCP 服务器集成

---

## 8. 数据分析仪表盘

### 8.1 统计指标

```typescript
interface DashboardData {
  summary: {
    totalExecutions: number
    executionsTrend: number
    totalTokens: number
    tokensTrend: number
    totalCost: number
    costTrend: number
    avgLatency: number
    latencyTrend: number
  }

  tokenUsageChart: { date: string; gpt4: number; claude: number; ollama: number }[]
  costByAgent: { agentName: string; cost: number }[]
  qualityTrend: { date: string; score: number }[]
  successRate: { success: number; failed: number }
  userSatisfaction: { positive: number; negative: number }
  topConsumers: { agentId: string; agentName: string; executions: number; tokens: number; cost: number }[]
}
```

### 8.2 仪表盘功能

**Phase 1：**
- 基础统计卡片（执行数、Token、费用、延迟）
- Token 使用趋势图
- 按 Agent 费用分布

**Phase 2：**
- 质量分数趋势
- 详细费用预测
- 导出报表（CSV/PDF）
- 设置消费预警

---

## 9. 项目结构

```
agent-builder/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/               # 认证相关页面
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── (dashboard)/          # 登录后主界面
│   │   │   ├── agents/           # Agent 管理
│   │   │   ├── prompts/          # Prompt 模板管理
│   │   │   ├── executions/       # 执行历史
│   │   │   ├── analytics/        # 数据分析仪表盘
│   │   │   └── settings/         # 用户设置
│   │   ├── api/                  # API Routes
│   │   └── layout.tsx
│   │
│   ├── components/               # React 组件
│   │   ├── ui/                   # 基础 UI (shadcn/ui)
│   │   ├── agent/
│   │   ├── prompt/
│   │   ├── execution/
│   │   ├── analytics/            # 图表组件
│   │   └── shared/
│   │
│   ├── lib/                      # 核心库
│   │   ├── llm/                  # LLM 抽象层
│   │   ├── engine/               # 执行引擎
│   │   ├── tools/                # 工具系统
│   │   ├── supabase/
│   │   └── utils/
│   │
│   └── types/
│
├── supabase/
│   ├── migrations/
│   └── functions/
│
└── config files...
```

---

## 10. 技术选型

```json
{
  "框架": "Next.js 14 (App Router)",
  "语言": "TypeScript",
  "样式": "Tailwind CSS",
  "UI 组件": "shadcn/ui",
  "状态管理": "Zustand + React Query",
  "数据库": "Supabase (Postgres)",
  "认证": "Supabase Auth",
  "实时": "Supabase Realtime",
  "LLM SDK": "Vercel AI SDK",
  "图表": "Recharts",
  "表单": "React Hook Form + Zod",
  "图标": "Lucide Icons"
}
```

---

## 11. Phase 1 实现计划

### Week 1: 基础设施
- 1.1 项目初始化 (Next.js + TypeScript + Tailwind + shadcn/ui)
- 1.2 Supabase 配置 (项目创建 + 数据库表 + RLS 策略)
- 1.3 认证系统 (登录/注册/登出 + 中间件保护)
- 1.4 基础布局 (Dashboard 框架 + 导航)

### Week 2: Agent 核心
- 2.1 Agent CRUD API
- 2.2 Agent 列表页面
- 2.3 Agent 编辑页面
- 2.4 Prompt 模板变量系统

### Week 3: LLM 集成
- 3.1 LLM 抽象层实现
- 3.2 OpenAI Adapter
- 3.3 Anthropic Adapter
- 3.4 模型配置 UI
- 3.5 API Key 安全存储

### Week 4: 执行引擎
- 4.1 执行 API
- 4.2 流式响应实现
- 4.3 测试对话面板
- 4.4 执行历史记录存储
- 4.5 历史记录查看页面

### Week 5: 反思 + 分析 + 收尾
- 5.1 基础反思机制
- 5.2 反思结果展示
- 5.3 用户反馈收集
- 5.4 基础数据分析仪表盘
- 5.5 整体测试 + 部署

---

## 12. Phase 1 完成后交付物

- ✅ 完整的用户认证系统
- ✅ 可创建和管理多个 Agent
- ✅ 支持 OpenAI / Anthropic / Ollama 三种模型
- ✅ Prompt 模板 + 变量系统
- ✅ 实时对话测试
- ✅ 基础反思（质量自检）
- ✅ 执行历史追踪
- ✅ 用户反馈收集
- ✅ Token 消耗和费用统计仪表盘
