# Agent Builder V2 - 工作流式设计方案

## 核心理念

**"能力积木 + 智能执行 + 透明可视"**

- 低使用门槛：粗粒度能力模块，选择即用
- 智能执行：自动并行调度、闭环优化
- 透明可视：实时展示执行过程
- 可扩展：内置 Tools + MCP + 自定义扩展
- 可导出：Python 包形式本地部署

## 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                    Agent Builder                        │
├─────────────────────────────────────────────────────────┤
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│  │ 网络研究 │ │ 代码开发 │ │ 数据分析 │ │ 文档处理 │       │  ← 能力模块
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘       │
├─────────────────────────────────────────────────────────┤
│  MCP 服务器: [GitHub ✓] [Database ✓] [+ 自定义]         │  ← MCP 集成
├─────────────────────────────────────────────────────────┤
│  ⚙ 智能执行引擎 (自动并行 + 闭环优化)                     │
├─────────────────────────────────────────────────────────┤
│  📊 实时执行可视化                                       │
└─────────────────────────────────────────────────────────┘
```

### 三层架构

1. **展示层** - 能力模块卡片 + 执行可视化
2. **编排层** - 智能执行引擎（并行调度、闭环优化）
3. **能力层** - Tools + MCP + 自定义扩展

---

## 能力模块设计

### 预置能力模块（MVP）

| 模块 | 描述 | 内置 Tools |
|------|------|-----------|
| **网络研究** | 搜索、抓取、总结网页信息 | Web Search, Web Scraper, Content Summarizer |
| **代码开发** | 编写、执行、调试代码 | Code Generator, Python Executor, Code Reviewer |
| **数据分析** | 处理、分析、可视化数据 | CSV Parser, SQL Query, Chart Generator |
| **文档处理** | 读写、转换、生成文档 | File Reader, PDF Parser, Markdown Writer |
| **知识问答** | 基于文档/知识库回答 | RAG Retriever, Context Builder |

### 数据结构

```typescript
interface CapabilityModule {
  id: string;
  name: string;
  icon: string;
  description: string;
  tools: Tool[];
  recommendedMCP: string[];
  inputTypes: ('text' | 'file' | 'url' | 'data')[];
  outputTypes: ('text' | 'file' | 'chart' | 'code')[];
  synergies: string[];
  conflicts: string[];
}
```

---

## 智能执行引擎

### 执行流程

```
用户输入任务
     ↓
┌─────────────────────────────────────┐
│         任务分析器 (Planner)         │
│  • 理解用户意图                       │
│  • 分解为子任务                       │
│  • 分析依赖关系                       │
└─────────────────────────────────────┘
     ↓
┌─────────────────────────────────────┐
│         执行调度器 (Scheduler)       │
│  • 构建执行 DAG                      │
│  • 无依赖任务 → 并行执行              │
│  • 有依赖任务 → 等待前置完成           │
└─────────────────────────────────────┘
     ↓
┌─────────────────────────────────────┐
│         质量检测器 (Evaluator)       │
│  • 检查输出完整性                     │
│  • 评估答案质量                       │
│  • 不达标 → 触发闭环优化              │
└─────────────────────────────────────┘
     ↓
  输出结果
```

### 执行状态机

```
PENDING → PLANNING → EXECUTING → EVALUATING → COMPLETED
              ↑                       │
              └───── OPTIMIZING ←─────┘
```

### 闭环优化配置

```typescript
interface ExecutionLoop {
  maxIterations: 3;
  qualityThreshold: 0.8;
  triggers: {
    lowQuality: true,
    incomplete: true,
    userFeedback: true,
  };
  strategies: [
    'retry_with_more_context',
    'switch_tool',
    'decompose_task',
    'ask_clarification',
  ];
}
```

---

## 实时执行可视化

### 界面布局

```
┌────────────────────────────────────────────────────────────────┐
│  任务: 搜索 AI 最新论文，分析趋势，生成报告                        │
├────────────────────────────────────────────────────────────────┤
│  执行流程图                                          耗时: 12s  │
│  ┌──────────┐                                                 │
│  │ 📋 规划  │ ✓ 0.8s                                          │
│  └────┬─────┘                                                 │
│       ├────────────┬────────────┐                             │
│       ▼            ▼            ▼                             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐                         │
│  │🔍 arXiv │ │🔍 Google│ │🔍 Twitter│  ← 并行执行              │
│  └────┬────┘ └────┬────┘ └────┬────┘                         │
│       └───────────┼───────────┘                               │
│                   ▼                                            │
│            ┌────────────┐                                      │
│            │ 📊 合并分析 │                                      │
│            └─────┬──────┘                                      │
│                  ▼                                             │
│            ┌────────────┐                                      │
│            │ 📝 生成报告 │                                      │
│            └────────────┘                                      │
├────────────────────────────────────────────────────────────────┤
│  实时日志                                                      │
└────────────────────────────────────────────────────────────────┘
```

### 节点状态

| 状态 | 图标 | 颜色 |
|------|------|------|
| 等待中 | ○ | 灰色 |
| 进行中 | ⏳ | 蓝色 + 动画 |
| 已完成 | ✓ | 绿色 |
| 优化中 | 🔄 | 橙色 |
| 失败 | ✗ | 红色 |

---

## MCP 集成

### 预置 MCP 服务器

- Filesystem - 文件系统操作
- GitHub - 代码仓库操作
- Database - 数据库查询
- Browser - 浏览器自动化
- Slack - 消息通知

### 连接配置

```typescript
interface MCPConnection {
  id: string;
  name: string;
  type: 'preset' | 'custom';
  transport: {
    type: 'stdio' | 'sse' | 'websocket';
    command?: string;
    url?: string;
    args?: string[];
  };
  credentials?: EncryptedCredentials;
  discoveredTools: Tool[];
  status: 'connected' | 'disconnected' | 'error';
}
```

---

## 导出与本地部署

### 导出格式：Python Package

```
research-assistant/
├── research_assistant/
│   ├── __init__.py
│   ├── agent.py
│   ├── capabilities/
│   ├── tools/
│   └── engine/
├── main.py
├── requirements.txt
├── .env.example
└── README.md
```

### 使用方式

```bash
# 安装
pip install -e .

# 配置
cp .env.example .env

# 运行
python main.py "你的任务"

# 交互模式
python main.py --interactive
```

---

## 数据模型

### Agent V2

```typescript
interface AgentV2 {
  id: string;
  userId: string;
  name: string;
  description: string;
  capabilities: string[];
  tools: AgentTool[];
  mcpConnections: MCPConnection[];
  executionConfig: ExecutionConfig;
  modelConfig: {
    planner: ModelSetting;
    executor: ModelSetting;
    evaluator: ModelSetting;
  };
}
```

### Execution V2

```typescript
interface ExecutionV2 {
  id: string;
  agentId: string;
  task: string;
  plan: ExecutionDAG;
  trace: ExecutionTrace[];
  result: unknown;
  status: 'running' | 'completed' | 'failed';
  stats: ExecutionStats;
}
```

---

## 实现计划

### Phase 1 - 基础重构
- 重构 Agent 数据模型
- 实现能力模块系统（5 个预置模块）
- 实现智能执行引擎（Planner + Scheduler + Evaluator）
- 实现执行可视化（DAG 渲染 + 实时状态）

### Phase 2 - MCP 集成
- MCP 客户端封装
- 预置 MCP 服务器
- 自定义 MCP 连接
- Tool 自动发现

### Phase 3 - 导出功能
- Python 代码生成器
- 项目模板系统
- 导出预览 UI

### Phase 4 - 增强功能
- 自定义能力模块
- 自定义 Tool 编辑器
- 执行回放
- 性能优化
