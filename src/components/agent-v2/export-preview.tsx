"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Download,
  FileCode,
  FileText,
  Package,
  Copy,
  Check,
  FolderTree,
  Code,
} from "lucide-react";
import type { AgentV2 } from "@/types/agent-v2";
import { generatePythonAgent, type ExportOptions, type ExportResult } from "@/lib/export";

interface ExportPreviewProps {
  agent: AgentV2;
}

export function ExportPreview({ agent }: ExportPreviewProps) {
  const [options, setOptions] = useState<ExportOptions>({
    includeReadme: true,
    includeRequirements: true,
    includeDocker: false,
    includeMCP: agent.mcp_connections.length > 0,
  });

  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // 生成导出结果
  const exportResult = useMemo(() => {
    return generatePythonAgent(agent, options);
  }, [agent, options]);

  // 文件树结构
  const fileTree = useMemo(() => {
    const tree: Record<string, string[]> = {};

    exportResult.files.forEach((file) => {
      const parts = file.path.split("/");
      const folder = parts.slice(0, -1).join("/") || "root";
      const fileName = parts[parts.length - 1];

      if (!tree[folder]) {
        tree[folder] = [];
      }
      tree[folder].push(fileName);
    });

    return tree;
  }, [exportResult]);

  // 获取文件图标
  const getFileIcon = (filename: string) => {
    if (filename.endsWith(".py")) return <FileCode className="h-4 w-4 text-blue-500" />;
    if (filename.endsWith(".md")) return <FileText className="h-4 w-4 text-gray-500" />;
    if (filename.endsWith(".txt")) return <FileText className="h-4 w-4 text-gray-500" />;
    if (filename === "Dockerfile") return <Package className="h-4 w-4 text-cyan-500" />;
    return <FileCode className="h-4 w-4" />;
  };

  // 复制文件内容
  const handleCopy = async (content: string) => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 下载所有文件
  const handleDownload = () => {
    // 创建一个简单的 zip 模拟（实际项目中可以使用 jszip）
    exportResult.files.forEach((file) => {
      const blob = new Blob([file.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.path.split("/").pop() || "file";
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const selectedFileContent = selectedFile
    ? exportResult.files.find((f) => f.path === selectedFile)?.content || ""
    : "";

  return (
    <div className="space-y-6">
      {/* 导出选项 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-4 w-4" />
            导出选项
          </CardTitle>
          <CardDescription>选择要包含在导出包中的文件</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="readme"
                checked={options.includeReadme}
                onCheckedChange={(checked) =>
                  setOptions({ ...options, includeReadme: checked })
                }
              />
              <Label htmlFor="readme">README.md</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="requirements"
                checked={options.includeRequirements}
                onCheckedChange={(checked) =>
                  setOptions({ ...options, includeRequirements: checked })
                }
              />
              <Label htmlFor="requirements">requirements.txt</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="docker"
                checked={options.includeDocker}
                onCheckedChange={(checked) =>
                  setOptions({ ...options, includeDocker: checked })
                }
              />
              <Label htmlFor="docker">Dockerfile</Label>
            </div>
            {agent.mcp_connections.length > 0 && (
              <div className="flex items-center space-x-2">
                <Switch
                  id="mcp"
                  checked={options.includeMCP}
                  onCheckedChange={(checked) =>
                    setOptions({ ...options, includeMCP: checked })
                  }
                />
                <Label htmlFor="mcp">MCP 工具</Label>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 文件预览 */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* 文件树 */}
        <Card className="md:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FolderTree className="h-4 w-4" />
              文件结构
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              <div className="space-y-2">
                {Object.entries(fileTree).map(([folder, files]) => (
                  <div key={folder}>
                    <p className="text-sm font-medium text-muted-foreground mb-1">
                      {folder === "root" ? "/" : `/${folder}/`}
                    </p>
                    <div className="space-y-1 ml-2">
                      {files.map((file) => {
                        const fullPath =
                          folder === "root" ? file : `${folder}/${file}`;
                        const isSelected = selectedFile === fullPath;

                        return (
                          <button
                            key={file}
                            className={cn(
                              "flex items-center gap-2 w-full px-2 py-1 rounded text-sm text-left transition-colors cursor-pointer",
                              isSelected
                                ? "bg-primary text-primary-foreground"
                                : "hover:bg-muted"
                            )}
                            onClick={() => setSelectedFile(fullPath)}
                          >
                            {getFileIcon(file)}
                            <span>{file}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* 代码预览 */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Code className="h-4 w-4" />
                {selectedFile || "选择文件查看代码"}
              </CardTitle>
              {selectedFile && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(selectedFileContent)}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-1" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-1" />
                      复制
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              {selectedFile ? (
                <pre className="text-sm font-mono bg-muted p-4 rounded-lg overflow-x-auto">
                  <code>{selectedFileContent}</code>
                </pre>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>点击左侧文件查看代码</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* 统计和下载 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-2xl font-bold">{exportResult.files.length}</p>
                <p className="text-xs text-muted-foreground">文件数量</p>
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {Math.round(
                    exportResult.files.reduce((sum, f) => sum + f.content.length, 0) /
                      1024
                  )}
                  KB
                </p>
                <p className="text-xs text-muted-foreground">总大小</p>
              </div>
              <div className="flex gap-1">
                <Badge variant="secondary">Python 3.11+</Badge>
                {options.includeDocker && <Badge variant="secondary">Docker</Badge>}
                {options.includeMCP && <Badge variant="secondary">MCP</Badge>}
              </div>
            </div>
            <Button onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              下载所有文件
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
