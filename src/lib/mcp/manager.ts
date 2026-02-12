import { MCPClient, type MCPToolCall, type MCPToolResult } from "./client";
import { presetMCPServers, getPresetMCPServer } from "./servers";
import type { MCPServer, MCPTool, MCPConnectionConfig } from "@/types/agent-v2";

export interface MCPManagerConfig {
  connections: MCPConnectionConfig[];
}

/**
 * MCP Manager - 管理多个 MCP 服务器连接
 */
export class MCPManager {
  private clients: Map<string, MCPClient> = new Map();
  private connectionConfigs: MCPConnectionConfig[];

  constructor(config: MCPManagerConfig) {
    this.connectionConfigs = config.connections;
  }

  /**
   * 连接所有配置的 MCP 服务器
   */
  async connectAll(): Promise<void> {
    const connectPromises = this.connectionConfigs.map((conn) =>
      this.connect(conn.server_id, conn.credentials)
    );

    await Promise.allSettled(connectPromises);
  }

  /**
   * 连接单个 MCP 服务器
   */
  async connect(
    serverId: string,
    credentials?: Record<string, string>
  ): Promise<void> {
    if (this.clients.has(serverId)) {
      console.log(`[MCPManager] Server ${serverId} already connected`);
      return;
    }

    const server = getPresetMCPServer(serverId);
    if (!server) {
      throw new Error(`Unknown MCP server: ${serverId}`);
    }

    const client = new MCPClient({
      server,
      credentials,
    });

    await client.connect();
    this.clients.set(serverId, client);
  }

  /**
   * 断开单个 MCP 服务器
   */
  async disconnect(serverId: string): Promise<void> {
    const client = this.clients.get(serverId);
    if (client) {
      await client.disconnect();
      this.clients.delete(serverId);
    }
  }

  /**
   * 断开所有 MCP 服务器
   */
  async disconnectAll(): Promise<void> {
    const disconnectPromises = Array.from(this.clients.values()).map((client) =>
      client.disconnect()
    );

    await Promise.allSettled(disconnectPromises);
    this.clients.clear();
  }

  /**
   * 获取所有已连接服务器的工具
   */
  getAllTools(): { serverId: string; tools: MCPTool[] }[] {
    const result: { serverId: string; tools: MCPTool[] }[] = [];

    for (const [serverId, client] of this.clients) {
      if (client.isConnected()) {
        result.push({
          serverId,
          tools: client.getTools(),
        });
      }
    }

    return result;
  }

  /**
   * 获取所有工具列表（扁平化）
   */
  getFlatTools(): { serverId: string; tool: MCPTool }[] {
    const result: { serverId: string; tool: MCPTool }[] = [];

    for (const [serverId, client] of this.clients) {
      if (client.isConnected()) {
        for (const tool of client.getTools()) {
          result.push({ serverId, tool });
        }
      }
    }

    return result;
  }

  /**
   * 调用工具
   */
  async callTool(
    serverId: string,
    call: MCPToolCall
  ): Promise<MCPToolResult> {
    const client = this.clients.get(serverId);
    if (!client) {
      return { success: false, error: `Server not connected: ${serverId}` };
    }

    return client.callTool(call);
  }

  /**
   * 智能调用工具（根据工具名自动找到对应服务器）
   */
  async smartCallTool(call: MCPToolCall): Promise<MCPToolResult> {
    // 查找包含该工具的服务器
    for (const [serverId, client] of this.clients) {
      const tools = client.getTools();
      if (tools.some((t) => t.name === call.name)) {
        return client.callTool(call);
      }
    }

    return { success: false, error: `Tool not found: ${call.name}` };
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus(): {
    serverId: string;
    server: MCPServer;
    connected: boolean;
    toolCount: number;
  }[] {
    return this.connectionConfigs.map((conn) => {
      const client = this.clients.get(conn.server_id);
      const server = getPresetMCPServer(conn.server_id);

      return {
        serverId: conn.server_id,
        server: server!,
        connected: client?.isConnected() ?? false,
        toolCount: client?.getTools().length ?? 0,
      };
    });
  }

  /**
   * 检查服务器是否已连接
   */
  isConnected(serverId: string): boolean {
    return this.clients.get(serverId)?.isConnected() ?? false;
  }

  /**
   * 获取预置 MCP 服务器列表
   */
  static getPresetServers(): MCPServer[] {
    return presetMCPServers;
  }

  /**
   * 根据能力模块推荐 MCP 服务器
   */
  static getRecommendedServers(capabilityIds: string[]): MCPServer[] {
    // 根据能力模块推荐 MCP
    const recommendations: Record<string, string[]> = {
      web_research: ["fetch", "puppeteer"],
      code_development: ["filesystem", "github"],
      data_analysis: ["postgres", "filesystem"],
      document_processing: ["filesystem", "memory"],
      knowledge_qa: ["memory", "fetch"],
    };

    const recommendedIds = new Set<string>();
    capabilityIds.forEach((capId) => {
      const servers = recommendations[capId] || [];
      servers.forEach((id) => recommendedIds.add(id));
    });

    return Array.from(recommendedIds)
      .map((id) => getPresetMCPServer(id))
      .filter((s): s is MCPServer => s !== undefined);
  }
}

/**
 * 创建 MCP Manager 实例
 */
export function createMCPManager(connections: MCPConnectionConfig[]): MCPManager {
  return new MCPManager({ connections });
}
