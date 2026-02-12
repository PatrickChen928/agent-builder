import type { CapabilityModule } from "@/types/agent-v2";

// ============================================
// 预置能力模块定义
// ============================================

export const webResearchCapability: CapabilityModule = {
  id: "web-research",
  name: "Web Research",
  nameZh: "网络研究",
  icon: "globe",
  description: "Search, scrape, and summarize information from the web",
  descriptionZh: "搜索、抓取、总结网页信息",
  category: "builtin",
  tools: [
    { toolId: "web_search", required: true },
    { toolId: "web_scraper", required: false },
    { toolId: "content_summarizer", required: true },
  ],
  recommendedMCP: ["browser", "firecrawl"],
  inputTypes: ["text", "url"],
  outputTypes: ["text"],
  synergies: ["data-analysis", "document-processing"],
  conflicts: [],
  promptFragment: `You have web research capabilities. You can:
- Search the web for information using search engines
- Scrape and extract content from web pages
- Summarize and synthesize information from multiple sources
Always cite your sources and verify information from multiple sources when possible.`,
};

export const codeDevelopmentCapability: CapabilityModule = {
  id: "code-development",
  name: "Code Development",
  nameZh: "代码开发",
  icon: "code",
  description: "Write, execute, and debug code in multiple languages",
  descriptionZh: "编写、执行、调试多种语言的代码",
  category: "builtin",
  tools: [
    { toolId: "code_generator", required: true },
    { toolId: "python_executor", required: true },
    { toolId: "code_reviewer", required: false },
  ],
  recommendedMCP: ["github", "filesystem"],
  inputTypes: ["text", "file", "code"],
  outputTypes: ["code", "text", "file"],
  synergies: ["data-analysis"],
  conflicts: [],
  promptFragment: `You have code development capabilities. You can:
- Write code in Python, JavaScript, and other languages
- Execute Python code to perform calculations and data processing
- Review and debug code for errors and improvements
Always write clean, well-documented code with proper error handling.`,
};

export const dataAnalysisCapability: CapabilityModule = {
  id: "data-analysis",
  name: "Data Analysis",
  nameZh: "数据分析",
  icon: "bar-chart",
  description: "Process, analyze, and visualize data",
  descriptionZh: "处理、分析、可视化数据",
  category: "builtin",
  tools: [
    { toolId: "csv_parser", required: true },
    { toolId: "data_analyzer", required: true },
    { toolId: "chart_generator", required: false },
  ],
  recommendedMCP: ["database", "filesystem"],
  inputTypes: ["file", "data", "text"],
  outputTypes: ["chart", "text", "data"],
  synergies: ["code-development", "web-research"],
  conflicts: [],
  promptFragment: `You have data analysis capabilities. You can:
- Parse and process CSV, JSON, and Excel files
- Perform statistical analysis and data transformations
- Generate charts and visualizations
Always validate data quality and explain your analysis methodology.`,
};

export const documentProcessingCapability: CapabilityModule = {
  id: "document-processing",
  name: "Document Processing",
  nameZh: "文档处理",
  icon: "file-text",
  description: "Read, write, and transform documents",
  descriptionZh: "读写、转换、生成文档",
  category: "builtin",
  tools: [
    { toolId: "file_reader", required: true },
    { toolId: "pdf_parser", required: false },
    { toolId: "markdown_writer", required: true },
  ],
  recommendedMCP: ["filesystem"],
  inputTypes: ["file", "text"],
  outputTypes: ["file", "text"],
  synergies: ["web-research", "knowledge-qa"],
  conflicts: [],
  promptFragment: `You have document processing capabilities. You can:
- Read and extract content from various file formats (PDF, Word, TXT, etc.)
- Generate well-formatted documents in Markdown or other formats
- Transform and convert documents between formats
Always preserve important formatting and structure in documents.`,
};

export const knowledgeQACapability: CapabilityModule = {
  id: "knowledge-qa",
  name: "Knowledge Q&A",
  nameZh: "知识问答",
  icon: "message-circle",
  description: "Answer questions based on documents and knowledge bases",
  descriptionZh: "基于文档/知识库回答问题",
  category: "builtin",
  tools: [
    { toolId: "rag_retriever", required: true },
    { toolId: "context_builder", required: true },
  ],
  recommendedMCP: ["filesystem", "database"],
  inputTypes: ["text", "file"],
  outputTypes: ["text"],
  synergies: ["document-processing", "web-research"],
  conflicts: [],
  promptFragment: `You have knowledge Q&A capabilities. You can:
- Retrieve relevant information from documents and knowledge bases
- Build context from multiple sources to answer questions
- Provide accurate answers with citations to source materials
Always base your answers on the retrieved information and cite sources.`,
};

// ============================================
// 能力模块注册表
// ============================================

export const builtinCapabilities: CapabilityModule[] = [
  webResearchCapability,
  codeDevelopmentCapability,
  dataAnalysisCapability,
  documentProcessingCapability,
  knowledgeQACapability,
];

export function getCapabilityById(id: string): CapabilityModule | undefined {
  return builtinCapabilities.find((c) => c.id === id);
}

export function getCapabilitiesByIds(ids: string[]): CapabilityModule[] {
  return ids
    .map((id) => getCapabilityById(id))
    .filter((c): c is CapabilityModule => c !== undefined);
}

export function buildSystemPrompt(capabilities: CapabilityModule[]): string {
  const fragments = capabilities.map((c) => c.promptFragment);

  return `You are an intelligent AI assistant with the following capabilities:

${fragments.join("\n\n")}

When given a task:
1. Analyze what needs to be done
2. Break it down into steps if needed
3. Use the appropriate tools for each step
4. Verify your results before presenting them

Always be helpful, accurate, and thorough in your responses.`;
}
