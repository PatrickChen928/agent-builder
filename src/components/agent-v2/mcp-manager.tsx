"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Folder,
  Github,
  Database,
  Globe,
  MessageSquare,
  Brain,
  Download,
  Sparkles,
  Plus,
  Check,
  Settings,
  Plug,
  AlertCircle,
} from "lucide-react";
import type { MCPServer, MCPConnectionConfig } from "@/types/agent-v2";
import { presetMCPServers, getPresetMCPServer } from "@/lib/mcp/servers";
import { MCPManager } from "@/lib/mcp/manager";

const iconMap: Record<string, React.ReactNode> = {
  folder: <Folder className="h-5 w-5" />,
  github: <Github className="h-5 w-5" />,
  database: <Database className="h-5 w-5" />,
  globe: <Globe className="h-5 w-5" />,
  "message-square": <MessageSquare className="h-5 w-5" />,
  brain: <Brain className="h-5 w-5" />,
  download: <Download className="h-5 w-5" />,
  sparkles: <Sparkles className="h-5 w-5" />,
};

interface MCPManagerUIProps {
  connections: MCPConnectionConfig[];
  onChange: (connections: MCPConnectionConfig[]) => void;
  selectedCapabilities?: string[];
}

export function MCPManagerUI({
  connections,
  onChange,
  selectedCapabilities = [],
}: MCPManagerUIProps) {
  const [credentialsDialogOpen, setCredentialsDialogOpen] = useState(false);
  const [selectedServer, setSelectedServer] = useState<MCPServer | null>(null);
  const [credentials, setCredentials] = useState<Record<string, string>>({});

  // 根据选中的能力获取推荐的 MCP
  const recommendedServers = useMemo(() => {
    return MCPManager.getRecommendedServers(selectedCapabilities);
  }, [selectedCapabilities]);

  const isServerConnected = (serverId: string) => {
    return connections.some((c) => c.server_id === serverId);
  };

  const isServerRecommended = (serverId: string) => {
    return recommendedServers.some((s) => s.id === serverId);
  };

  const handleToggleServer = (server: MCPServer) => {
    if (isServerConnected(server.id)) {
      // 断开连接
      onChange(connections.filter((c) => c.server_id !== server.id));
    } else {
      // 需要凭证的服务器，打开配置对话框
      if (server.required_credentials.length > 0) {
        setSelectedServer(server);
        setCredentials({});
        setCredentialsDialogOpen(true);
      } else {
        // 直接连接
        onChange([...connections, { server_id: server.id }]);
      }
    }
  };

  const handleSaveCredentials = () => {
    if (!selectedServer) return;

    // 检查是否所有必填字段都已填写
    const allFilled = selectedServer.required_credentials.every(
      (cred) => credentials[cred.key]?.trim()
    );

    if (!allFilled) {
      return;
    }

    onChange([
      ...connections,
      { server_id: selectedServer.id, credentials },
    ]);

    setCredentialsDialogOpen(false);
    setSelectedServer(null);
    setCredentials({});
  };

  const handleEditCredentials = (server: MCPServer) => {
    const conn = connections.find((c) => c.server_id === server.id);
    setSelectedServer(server);
    setCredentials(conn?.credentials || {});
    setCredentialsDialogOpen(true);
  };

  const handleUpdateCredentials = () => {
    if (!selectedServer) return;

    onChange(
      connections.map((c) =>
        c.server_id === selectedServer.id ? { ...c, credentials } : c
      )
    );

    setCredentialsDialogOpen(false);
    setSelectedServer(null);
    setCredentials({});
  };

  const connectedCount = connections.length;

  return (
    <div className="space-y-6">
      {/* 连接状态概览 */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Plug className="h-4 w-4" />
                MCP 服务器
              </CardTitle>
              <CardDescription>
                连接 MCP 服务器以扩展 Agent 能力
              </CardDescription>
            </div>
            <Badge variant={connectedCount > 0 ? "default" : "secondary"}>
              {connectedCount} 已连接
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* 推荐的 MCP */}
      {recommendedServers.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            基于你选择的能力推荐
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {recommendedServers.map((server) => (
              <MCPServerCard
                key={server.id}
                server={server}
                isConnected={isServerConnected(server.id)}
                isRecommended={true}
                onToggle={() => handleToggleServer(server)}
                onEditCredentials={() => handleEditCredentials(server)}
              />
            ))}
          </div>
        </div>
      )}

      {/* 所有预置 MCP */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">所有可用服务器</h3>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {presetMCPServers
            .filter((s) => !isServerRecommended(s.id))
            .map((server) => (
              <MCPServerCard
                key={server.id}
                server={server}
                isConnected={isServerConnected(server.id)}
                isRecommended={false}
                onToggle={() => handleToggleServer(server)}
                onEditCredentials={() => handleEditCredentials(server)}
              />
            ))}
        </div>
      </div>

      {/* 已连接的服务器详情 */}
      {connectedCount > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">已连接服务器</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {connections.map((conn) => {
                const server = getPresetMCPServer(conn.server_id);
                if (!server) return null;

                return (
                  <div
                    key={conn.server_id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        {iconMap[server.icon] || <Sparkles className="h-5 w-5" />}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{server.nameZh}</p>
                        <p className="text-xs text-muted-foreground">
                          {server.required_credentials.length > 0
                            ? "已配置凭证"
                            : "无需凭证"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {server.required_credentials.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditCredentials(server)}
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                      )}
                      <Switch
                        checked={true}
                        onCheckedChange={() => handleToggleServer(server)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 凭证配置对话框 */}
      <Dialog open={credentialsDialogOpen} onOpenChange={setCredentialsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedServer && iconMap[selectedServer.icon]}
              配置 {selectedServer?.nameZh}
            </DialogTitle>
            <DialogDescription>
              请填写连接所需的凭证信息
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedServer?.required_credentials.map((cred) => (
              <div key={cred.key} className="space-y-2">
                <Label htmlFor={cred.key}>{cred.label}</Label>
                <Input
                  id={cred.key}
                  type={cred.type === "password" ? "password" : "text"}
                  placeholder={cred.placeholder}
                  value={credentials[cred.key] || ""}
                  onChange={(e) =>
                    setCredentials({ ...credentials, [cred.key]: e.target.value })
                  }
                />
              </div>
            ))}

            <div className="flex items-start gap-2 p-3 rounded-lg bg-muted">
              <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                凭证仅在本地使用，不会上传到服务器
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCredentialsDialogOpen(false)}>
              取消
            </Button>
            <Button
              onClick={
                isServerConnected(selectedServer?.id || "")
                  ? handleUpdateCredentials
                  : handleSaveCredentials
              }
            >
              {isServerConnected(selectedServer?.id || "") ? "更新" : "连接"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface MCPServerCardProps {
  server: MCPServer;
  isConnected: boolean;
  isRecommended: boolean;
  onToggle: () => void;
  onEditCredentials: () => void;
}

function MCPServerCard({
  server,
  isConnected,
  isRecommended,
  onToggle,
  onEditCredentials,
}: MCPServerCardProps) {
  return (
    <Card
      className={cn(
        "cursor-pointer transition-all hover:shadow-md",
        isConnected && "ring-2 ring-primary bg-primary/5",
        isRecommended && !isConnected && "ring-1 ring-dashed ring-primary/50"
      )}
      onClick={onToggle}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "p-2 rounded-lg",
                isConnected ? "bg-primary text-primary-foreground" : "bg-muted"
              )}
            >
              {iconMap[server.icon] || <Sparkles className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm">{server.nameZh}</p>
                {isRecommended && !isConnected && (
                  <Badge variant="outline" className="text-xs">
                    推荐
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {server.descriptionZh}
              </p>
              {server.required_credentials.length > 0 && (
                <Badge variant="secondary" className="text-xs mt-2">
                  需要凭证
                </Badge>
              )}
            </div>
          </div>

          <div onClick={(e) => e.stopPropagation()}>
            {isConnected ? (
              <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                <Check className="h-4 w-4 text-primary-foreground" />
              </div>
            ) : (
              <div className="h-6 w-6 rounded-full border-2 border-muted-foreground/30" />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
