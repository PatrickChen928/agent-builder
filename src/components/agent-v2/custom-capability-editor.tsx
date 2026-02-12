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
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  Sparkles,
  Globe,
  Code,
  BarChart3,
  FileText,
  MessageCircle,
  Wrench,
} from "lucide-react";
import type { CapabilityModule } from "@/types/agent-v2";

const iconOptions = [
  { value: "globe", label: "Globe", icon: <Globe className="h-4 w-4" /> },
  { value: "code", label: "Code", icon: <Code className="h-4 w-4" /> },
  { value: "bar-chart", label: "Chart", icon: <BarChart3 className="h-4 w-4" /> },
  { value: "file-text", label: "File", icon: <FileText className="h-4 w-4" /> },
  { value: "message-circle", label: "Message", icon: <MessageCircle className="h-4 w-4" /> },
  { value: "sparkles", label: "Sparkles", icon: <Sparkles className="h-4 w-4" /> },
  { value: "wrench", label: "Wrench", icon: <Wrench className="h-4 w-4" /> },
];

const inputTypeOptions = ["text", "file", "url", "data", "code"] as const;
const outputTypeOptions = ["text", "file", "chart", "code", "data"] as const;

interface CustomCapabilityEditorProps {
  capabilities: CapabilityModule[];
  onChange: (capabilities: CapabilityModule[]) => void;
}

export function CustomCapabilityEditor({
  capabilities,
  onChange,
}: CustomCapabilityEditorProps) {
  const [editingCapability, setEditingCapability] = useState<CapabilityModule | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const customCapabilities = capabilities.filter((c) => c.category === "custom");

  const handleCreate = () => {
    setEditingCapability({
      id: `custom_${Date.now()}`,
      name: "",
      nameZh: "",
      icon: "sparkles",
      description: "",
      descriptionZh: "",
      category: "custom",
      tools: [],
      recommendedMCP: [],
      inputTypes: ["text"],
      outputTypes: ["text"],
      synergies: [],
      conflicts: [],
      promptFragment: "",
    });
    setIsDialogOpen(true);
  };

  const handleEdit = (capability: CapabilityModule) => {
    setEditingCapability({ ...capability });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!editingCapability) return;

    const existingIndex = capabilities.findIndex((c) => c.id === editingCapability.id);

    if (existingIndex >= 0) {
      const updated = [...capabilities];
      updated[existingIndex] = editingCapability;
      onChange(updated);
    } else {
      onChange([...capabilities, editingCapability]);
    }

    setIsDialogOpen(false);
    setEditingCapability(null);
  };

  const handleDelete = (id: string) => {
    onChange(capabilities.filter((c) => c.id !== id));
  };

  const addTool = () => {
    if (!editingCapability) return;
    setEditingCapability({
      ...editingCapability,
      tools: [...editingCapability.tools, { toolId: "", required: false }],
    });
  };

  const updateTool = (index: number, field: "toolId" | "required", value: string | boolean) => {
    if (!editingCapability) return;
    const tools = [...editingCapability.tools];
    tools[index] = { ...tools[index], [field]: value };
    setEditingCapability({ ...editingCapability, tools });
  };

  const removeTool = (index: number) => {
    if (!editingCapability) return;
    setEditingCapability({
      ...editingCapability,
      tools: editingCapability.tools.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-4">
      {/* 自定义能力列表 */}
      {customCapabilities.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">自定义能力模块</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {customCapabilities.map((cap) => (
              <Card key={cap.id} className="relative">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-muted">
                        {iconOptions.find((i) => i.value === cap.icon)?.icon || (
                          <Sparkles className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <CardTitle className="text-sm">{cap.nameZh || cap.name}</CardTitle>
                        <CardDescription className="text-xs">
                          {cap.descriptionZh || cap.description}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleEdit(cap)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(cap.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1">
                    {cap.tools.slice(0, 3).map((tool, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {tool.toolId}
                      </Badge>
                    ))}
                    {cap.tools.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{cap.tools.length - 3}
                      </Badge>
                    )}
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
        创建自定义能力模块
      </Button>

      {/* 编辑对话框 */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCapability?.id.startsWith("custom_") &&
              !capabilities.some((c) => c.id === editingCapability?.id)
                ? "创建能力模块"
                : "编辑能力模块"}
            </DialogTitle>
            <DialogDescription>
              定义一个自定义能力模块，包含相关的工具和配置
            </DialogDescription>
          </DialogHeader>

          {editingCapability && (
            <div className="space-y-4 py-4">
              {/* 基本信息 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">名称 (英文)</Label>
                  <Input
                    id="name"
                    value={editingCapability.name}
                    onChange={(e) =>
                      setEditingCapability({ ...editingCapability, name: e.target.value })
                    }
                    placeholder="Custom Research"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nameZh">名称 (中文)</Label>
                  <Input
                    id="nameZh"
                    value={editingCapability.nameZh}
                    onChange={(e) =>
                      setEditingCapability({ ...editingCapability, nameZh: e.target.value })
                    }
                    placeholder="自定义研究"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="description">描述 (英文)</Label>
                  <Input
                    id="description"
                    value={editingCapability.description}
                    onChange={(e) =>
                      setEditingCapability({ ...editingCapability, description: e.target.value })
                    }
                    placeholder="Custom research capability"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descriptionZh">描述 (中文)</Label>
                  <Input
                    id="descriptionZh"
                    value={editingCapability.descriptionZh}
                    onChange={(e) =>
                      setEditingCapability({
                        ...editingCapability,
                        descriptionZh: e.target.value,
                      })
                    }
                    placeholder="自定义研究能力"
                  />
                </div>
              </div>

              {/* 图标选择 */}
              <div className="space-y-2">
                <Label>图标</Label>
                <div className="flex gap-2">
                  {iconOptions.map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant={editingCapability.icon === option.value ? "default" : "outline"}
                      size="icon"
                      onClick={() =>
                        setEditingCapability({ ...editingCapability, icon: option.value })
                      }
                    >
                      {option.icon}
                    </Button>
                  ))}
                </div>
              </div>

              {/* 输入输出类型 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>输入类型</Label>
                  <div className="flex flex-wrap gap-1">
                    {inputTypeOptions.map((type) => (
                      <Badge
                        key={type}
                        variant={
                          editingCapability.inputTypes.includes(type) ? "default" : "outline"
                        }
                        className="cursor-pointer"
                        onClick={() => {
                          const types = editingCapability.inputTypes.includes(type)
                            ? editingCapability.inputTypes.filter((t) => t !== type)
                            : [...editingCapability.inputTypes, type];
                          setEditingCapability({ ...editingCapability, inputTypes: types });
                        }}
                      >
                        {type}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>输出类型</Label>
                  <div className="flex flex-wrap gap-1">
                    {outputTypeOptions.map((type) => (
                      <Badge
                        key={type}
                        variant={
                          editingCapability.outputTypes.includes(type) ? "default" : "outline"
                        }
                        className="cursor-pointer"
                        onClick={() => {
                          const types = editingCapability.outputTypes.includes(type)
                            ? editingCapability.outputTypes.filter((t) => t !== type)
                            : [...editingCapability.outputTypes, type];
                          setEditingCapability({ ...editingCapability, outputTypes: types });
                        }}
                      >
                        {type}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* 工具列表 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>关联工具</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addTool}>
                    <Plus className="h-4 w-4 mr-1" />
                    添加工具
                  </Button>
                </div>
                <div className="space-y-2">
                  {editingCapability.tools.map((tool, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={tool.toolId}
                        onChange={(e) => updateTool(index, "toolId", e.target.value)}
                        placeholder="tool_id"
                        className="flex-1"
                      />
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="checkbox"
                          checked={tool.required}
                          onChange={(e) => updateTool(index, "required", e.target.checked)}
                          className="rounded"
                        />
                        必需
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeTool(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {editingCapability.tools.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-2">
                      暂无关联工具
                    </p>
                  )}
                </div>
              </div>

              {/* Prompt 片段 */}
              <div className="space-y-2">
                <Label htmlFor="promptFragment">Prompt 片段</Label>
                <Textarea
                  id="promptFragment"
                  value={editingCapability.promptFragment}
                  onChange={(e) =>
                    setEditingCapability({
                      ...editingCapability,
                      promptFragment: e.target.value,
                    })
                  }
                  placeholder="你是一个专业的研究助手..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  这段文本会被添加到 Agent 的系统提示词中
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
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
