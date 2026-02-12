import type { MCPServer } from "@/types/agent-v2";

/**
 * 预置 MCP 服务器定义
 */

export const filesystemMCP: MCPServer = {
  id: "filesystem",
  name: "Filesystem",
  nameZh: "文件系统",
  description: "Read, write, and manage files on the local filesystem",
  descriptionZh: "读写和管理本地文件系统",
  type: "preset",
  icon: "folder",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", "/tmp"],
  },
  required_credentials: [],
};

export const githubMCP: MCPServer = {
  id: "github",
  name: "GitHub",
  nameZh: "GitHub",
  description: "Interact with GitHub repositories, issues, and pull requests",
  descriptionZh: "操作 GitHub 仓库、Issues 和 PR",
  type: "preset",
  icon: "github",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-github"],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: "${GITHUB_TOKEN}",
    },
  },
  required_credentials: [
    {
      key: "GITHUB_TOKEN",
      label: "GitHub Token",
      type: "password",
      placeholder: "ghp_xxxxxxxxxxxx",
    },
  ],
};

export const postgresMCP: MCPServer = {
  id: "postgres",
  name: "PostgreSQL",
  nameZh: "PostgreSQL 数据库",
  description: "Query and manage PostgreSQL databases",
  descriptionZh: "查询和管理 PostgreSQL 数据库",
  type: "preset",
  icon: "database",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-postgres", "${DATABASE_URL}"],
  },
  required_credentials: [
    {
      key: "DATABASE_URL",
      label: "Database URL",
      type: "password",
      placeholder: "postgresql://user:pass@host:5432/db",
    },
  ],
};

export const puppeteerMCP: MCPServer = {
  id: "puppeteer",
  name: "Browser",
  nameZh: "浏览器自动化",
  description: "Automate web browsers with Puppeteer",
  descriptionZh: "使用 Puppeteer 自动化浏览器操作",
  type: "preset",
  icon: "globe",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-puppeteer"],
  },
  required_credentials: [],
};

export const slackMCP: MCPServer = {
  id: "slack",
  name: "Slack",
  nameZh: "Slack",
  description: "Send messages and interact with Slack workspaces",
  descriptionZh: "发送消息和操作 Slack 工作区",
  type: "preset",
  icon: "message-square",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-slack"],
    env: {
      SLACK_BOT_TOKEN: "${SLACK_TOKEN}",
    },
  },
  required_credentials: [
    {
      key: "SLACK_TOKEN",
      label: "Slack Bot Token",
      type: "password",
      placeholder: "xoxb-xxxxxxxxxxxx",
    },
  ],
};

export const memoryMCP: MCPServer = {
  id: "memory",
  name: "Memory",
  nameZh: "记忆存储",
  description: "Persistent memory storage for agents",
  descriptionZh: "为 Agent 提供持久化记忆存储",
  type: "preset",
  icon: "brain",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-memory"],
  },
  required_credentials: [],
};

export const fetchMCP: MCPServer = {
  id: "fetch",
  name: "Web Fetch",
  nameZh: "网页抓取",
  description: "Fetch and parse web pages",
  descriptionZh: "抓取和解析网页内容",
  type: "preset",
  icon: "download",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-fetch"],
  },
  required_credentials: [],
};

export const everythingMCP: MCPServer = {
  id: "everything",
  name: "Everything",
  nameZh: "全能测试",
  description: "MCP test server with various tool examples",
  descriptionZh: "MCP 测试服务器，包含各种工具示例",
  type: "preset",
  icon: "sparkles",
  transport: {
    type: "stdio",
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-everything"],
  },
  required_credentials: [],
};

/**
 * 所有预置 MCP 服务器
 */
export const presetMCPServers: MCPServer[] = [
  filesystemMCP,
  githubMCP,
  postgresMCP,
  puppeteerMCP,
  slackMCP,
  memoryMCP,
  fetchMCP,
  everythingMCP,
];

/**
 * 根据 ID 获取预置 MCP 服务器
 */
export function getPresetMCPServer(id: string): MCPServer | undefined {
  return presetMCPServers.find((s) => s.id === id);
}

/**
 * 根据推荐获取 MCP 服务器
 */
export function getRecommendedMCPServers(recommended: string[]): MCPServer[] {
  return recommended
    .map((id) => getPresetMCPServer(id))
    .filter((s): s is MCPServer => s !== undefined);
}
