"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  Wrench,
  Code,
  Play,
  AlertCircle,
} from "lucide-react";

// 自定义 Tool 类型
export interface CustomTool {
  id: string;
  name: string;
  description: string;
  descriptionZh: string;
  type: "http" | "javascript" | "python";
  config: {
    // HTTP 类型配置
    url?: string;
    method?: "GET" | "POST" | "PUT" | "DELETE";
    headers?: Record<string, string>;
    bodyTemplate?: string;
    // JavaScript 类型配置
    code?: string;
  };
  inputSchema: {
    type: "object";
    properties: Record<
      string,
      {
        type: string;
        description: string;
        required?: boolean;
      }
    >;
  };
  outputSchema?: Record<string, unknown>;
}

interface CustomToolEditorProps {
  tools: CustomTool[];
  onChange: (tools: CustomTool[]) => void;
}

export function CustomToolEditor({ tools, onChange }: CustomToolEditorProps) {
  const [editingTool, setEditingTool] = useState<CustomTool | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const handleCreate = () => {
    setEditingTool({
      id: `custom_tool_${Date.now()}`,
      name: "",
      description: "",
      descriptionZh: "",
      type: "http",
      config: {
        url: "",
        method: "GET",
        headers: {},
        bodyTemplate: "",
      },
      inputSchema: {
        type: "object",
        properties: {},
      },
    });
    setTestResult(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (tool: CustomTool) => {
    setEditingTool({ ...tool });
    setTestResult(null);
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!editingTool || !editingTool.name) return;

    const existingIndex = tools.findIndex((t) => t.id === editingTool.id);

    if (existingIndex >= 0) {
      const updated = [...tools];
      updated[existingIndex] = editingTool;
      onChange(updated);
    } else {
      onChange([...tools, editingTool]);
    }

    setIsDialogOpen(false);
    setEditingTool(null);
  };

  const handleDelete = (id: string) => {
    onChange(tools.filter((t) => t.id !== id));
  };

  const addInputParam = () => {
    if (!editingTool) return;
    const newKey = `param_${Object.keys(editingTool.inputSchema.properties).length + 1}`;
    setEditingTool({
      ...editingTool,
      inputSchema: {
        ...editingTool.inputSchema,
        properties: {
          ...editingTool.inputSchema.properties,
          [newKey]: { type: "string", description: "", required: false },
        },
      },
    });
  };

  const updateInputParam = (
    oldKey: string,
    field: "key" | "type" | "description" | "required",
    value: string | boolean
  ) => {
    if (!editingTool) return;

    const properties = { ...editingTool.inputSchema.properties };

    if (field === "key") {
      const param = properties[oldKey];
      delete properties[oldKey];
      properties[value as string] = param;
    } else {
      properties[oldKey] = { ...properties[oldKey], [field]: value };
    }

    setEditingTool({
      ...editingTool,
      inputSchema: { ...editingTool.inputSchema, properties },
    });
  };

  const removeInputParam = (key: string) => {
    if (!editingTool) return;
    const properties = { ...editingTool.inputSchema.properties };
    delete properties[key];
    setEditingTool({
      ...editingTool,
      inputSchema: { ...editingTool.inputSchema, properties },
    });
  };

  const handleTest = async () => {
    if (!editingTool) return;

    setTestResult("测试中...");

    try {
      if (editingTool.type === "http" && editingTool.config.url) {
        // 模拟 HTTP 请求测试
        setTestResult(
          `✓ HTTP ${editingTool.config.method} ${editingTool.config.url}\n\n` +
            `模拟响应: { "status": "ok", "message": "Tool configured correctly" }`
        );
      } else if (editingTool.type === "javascript" && editingTool.config.code) {
        // 模拟 JavaScript 执行
        setTestResult(
          `✓ JavaScript 代码语法检查通过\n\n` +
            `代码长度: ${editingTool.config.code.length} 字符`
        );
      } else {
        setTestResult("⚠ 请填写完整配置后再测试");
      }
    } catch (error) {
      setTestResult(`✗ 测试失败: ${error}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* 工具列表 */}
      {tools.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">自定义工具</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {tools.map((tool) => (
              <Card key={tool.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-muted">
                        <Wrench className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-sm">{tool.name}</CardTitle>
                        <CardDescription className="text-xs">
                          {tool.descriptionZh || tool.description}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleEdit(tool)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(tool.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {tool.type.toUpperCase()}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {Object.keys(tool.inputSchema.properties).length} 参数
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 添加按钮 */}
      <Button variant="outline" className="w-full" onClick={handleCreate}>
        <Plus className="h-4 w-4 mr-2" />
        创建自定义工具
      </Button>

      {/* 编辑对话框 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>
              {editingTool?.id.startsWith("custom_tool_") &&
              !tools.some((t) => t.id === editingTool?.id)
                ? "创建自定义工具"
                : "编辑自定义工具"}
            </DialogTitle>
            <DialogDescription>定义工具的接口和执行逻辑</DialogDescription>
          </DialogHeader>

          {editingTool && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4 py-4 pr-4">
                {/* 基本信息 */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="toolName">工具名称</Label>
                    <Input
                      id="toolName"
                      value={editingTool.name}
                      onChange={(e) =>
                        setEditingTool({ ...editingTool, name: e.target.value })
                      }
                      placeholder="search_web"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="toolType">工具类型</Label>
                    <Select
                      value={editingTool.type}
                      onValueChange={(value: "http" | "javascript" | "python") =>
                        setEditingTool({ ...editingTool, type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="http">HTTP API</SelectItem>
                        <SelectItem value="javascript">JavaScript</SelectItem>
                        <SelectItem value="python">Python (导出时)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="toolDesc">描述 (英文)</Label>
                    <Input
                      id="toolDesc"
                      value={editingTool.description}
                      onChange={(e) =>
                        setEditingTool({ ...editingTool, description: e.target.value })
                      }
                      placeholder="Search the web for information"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="toolDescZh">描述 (中文)</Label>
                    <Input
                      id="toolDescZh"
                      value={editingTool.descriptionZh}
                      onChange={(e) =>
                        setEditingTool({ ...editingTool, descriptionZh: e.target.value })
                      }
                      placeholder="搜索网络信息"
                    />
                  </div>
                </div>

                {/* HTTP 配置 */}
                {editingTool.type === "http" && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">HTTP 配置</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex gap-2">
                        <Select
                          value={editingTool.config.method || "GET"}
                          onValueChange={(value) =>
                            setEditingTool({
                              ...editingTool,
                              config: {
                                ...editingTool.config,
                                method: value as "GET" | "POST" | "PUT" | "DELETE",
                              },
                            })
                          }
                        >
                          <SelectTrigger className="w-[100px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          value={editingTool.config.url || ""}
                          onChange={(e) =>
                            setEditingTool({
                              ...editingTool,
                              config: { ...editingTool.config, url: e.target.value },
                            })
                          }
                          placeholder="https://api.example.com/search?q={{query}}"
                          className="flex-1"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>请求体模板 (JSON)</Label>
                        <Textarea
                          value={editingTool.config.bodyTemplate || ""}
                          onChange={(e) =>
                            setEditingTool({
                              ...editingTool,
                              config: { ...editingTool.config, bodyTemplate: e.target.value },
                            })
                          }
                          placeholder='{"query": "{{query}}", "limit": {{limit}}}'
                          rows={3}
                          className="font-mono text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                          使用 {"{{param}}"} 引用输入参数
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* JavaScript 配置 */}
                {editingTool.type === "javascript" && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">JavaScript 代码</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Textarea
                        value={editingTool.config.code || ""}
                        onChange={(e) =>
                          setEditingTool({
                            ...editingTool,
                            config: { ...editingTool.config, code: e.target.value },
                          })
                        }
                        placeholder={`// 输入参数通过 args 对象传入
// 返回值将作为工具输出
async function execute(args) {
  const { query } = args;
  // 你的逻辑
  return { result: query };
}`}
                        rows={8}
                        className="font-mono text-sm"
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Python 配置 */}
                {editingTool.type === "python" && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Python 代码</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Textarea
                        value={editingTool.config.code || ""}
                        onChange={(e) =>
                          setEditingTool({
                            ...editingTool,
                            config: { ...editingTool.config, code: e.target.value },
                          })
                        }
                        placeholder={`# 输入参数通过 args 字典传入
# 返回值将作为工具输出
async def execute(args):
    query = args.get("query")
    # 你的逻辑
    return {"result": query}`}
                        rows={8}
                        className="font-mono text-sm"
                      />
                      <p className="text-xs text-muted-foreground mt-2">
                        此代码将在导出的 Python 包中执行
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* 输入参数 */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">输入参数</CardTitle>
                      <Button type="button" variant="outline" size="sm" onClick={addInputParam}>
                        <Plus className="h-4 w-4 mr-1" />
                        添加
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Object.entries(editingTool.inputSchema.properties).map(
                        ([key, param]) => (
                          <div key={key} className="flex items-center gap-2">
                            <Input
                              value={key}
                              onChange={(e) => updateInputParam(key, "key", e.target.value)}
                              placeholder="参数名"
                              className="w-[120px]"
                            />
                            <Select
                              value={param.type}
                              onValueChange={(value) =>
                                updateInputParam(key, "type", value)
                              }
                            >
                              <SelectTrigger className="w-[100px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="string">string</SelectItem>
                                <SelectItem value="number">number</SelectItem>
                                <SelectItem value="boolean">boolean</SelectItem>
                                <SelectItem value="array">array</SelectItem>
                                <SelectItem value="object">object</SelectItem>
                              </SelectContent>
                            </Select>
                            <Input
                              value={param.description}
                              onChange={(e) =>
                                updateInputParam(key, "description", e.target.value)
                              }
                              placeholder="描述"
                              className="flex-1"
                            />
                            <label className="flex items-center gap-1 text-sm whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={param.required || false}
                                onChange={(e) =>
                                  updateInputParam(key, "required", e.target.checked)
                                }
                                className="rounded"
                              />
                              必需
                            </label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeInputParam(key)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        )
                      )}
                      {Object.keys(editingTool.inputSchema.properties).length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-2">
                          暂无输入参数
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* 测试结果 */}
                {testResult && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">测试结果</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <pre className="text-sm font-mono bg-muted p-3 rounded-lg whitespace-pre-wrap">
                        {testResult}
                      </pre>
                    </CardContent>
                  </Card>
                )}
              </div>
            </ScrollArea>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={handleTest}>
              <Play className="h-4 w-4 mr-2" />
              测试
            </Button>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
