"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Globe,
  Code,
  BarChart3,
  FileText,
  MessageCircle,
  Check,
  Sparkles,
} from "lucide-react";
import type { CapabilityModule } from "@/types/agent-v2";
import { builtinCapabilities } from "@/lib/capabilities";

const iconMap: Record<string, React.ReactNode> = {
  globe: <Globe className="h-6 w-6" />,
  code: <Code className="h-6 w-6" />,
  "bar-chart": <BarChart3 className="h-6 w-6" />,
  "file-text": <FileText className="h-6 w-6" />,
  "message-circle": <MessageCircle className="h-6 w-6" />,
};

interface CapabilitySelectorProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function CapabilitySelector({ selected, onChange }: CapabilitySelectorProps) {
  const toggleCapability = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const selectedCapabilities = builtinCapabilities.filter((c) =>
    selected.includes(c.id)
  );

  // 获取推荐的协同能力
  const getSynergies = () => {
    const synergies = new Set<string>();
    selectedCapabilities.forEach((c) => {
      c.synergies.forEach((s) => {
        if (!selected.includes(s)) {
          synergies.add(s);
        }
      });
    });
    return Array.from(synergies);
  };

  const synergies = getSynergies();

  return (
    <div className="space-y-6">
      {/* 能力模块网格 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {builtinCapabilities.map((capability) => {
          const isSelected = selected.includes(capability.id);
          const isSynergy = synergies.includes(capability.id);

          return (
            <Card
              key={capability.id}
              className={cn(
                "cursor-pointer transition-all duration-200 hover:shadow-md",
                isSelected && "ring-2 ring-primary bg-primary/5",
                isSynergy && !isSelected && "ring-1 ring-dashed ring-primary/50"
              )}
              onClick={() => toggleCapability(capability.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "p-2 rounded-lg",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}
                  >
                    {iconMap[capability.icon] || <Sparkles className="h-6 w-6" />}
                  </div>
                  <div className="flex items-center gap-2">
                    {isSynergy && !isSelected && (
                      <Badge variant="outline" className="text-xs">
                        推荐
                      </Badge>
                    )}
                    {isSelected && (
                      <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-4 w-4 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                </div>
                <CardTitle className="text-lg mt-3">{capability.nameZh}</CardTitle>
                <CardDescription>{capability.descriptionZh}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1">
                  {capability.tools.slice(0, 3).map((tool) => (
                    <Badge key={tool.toolId} variant="secondary" className="text-xs">
                      {tool.toolId.replace(/_/g, " ")}
                    </Badge>
                  ))}
                  {capability.tools.length > 3 && (
                    <Badge variant="secondary" className="text-xs">
                      +{capability.tools.length - 3}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 已选择的能力 */}
      {selected.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">已选择的能力</CardTitle>
            <CardDescription>
              这些能力模块将组合成你的 Agent
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {selectedCapabilities.map((cap) => (
                <Badge
                  key={cap.id}
                  variant="default"
                  className="gap-1 cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCapability(cap.id);
                  }}
                >
                  {cap.nameZh}
                  <span className="ml-1 opacity-60">×</span>
                </Badge>
              ))}
            </div>

            {/* 显示将包含的 tools */}
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">
                将包含 {selectedCapabilities.reduce((sum, c) => sum + c.tools.length, 0)} 个 Tools:
              </p>
              <div className="flex flex-wrap gap-1">
                {selectedCapabilities
                  .flatMap((c) => c.tools)
                  .slice(0, 10)
                  .map((tool, index) => (
                    <Badge key={`${tool.toolId}-${index}`} variant="outline" className="text-xs">
                      {tool.toolId.replace(/_/g, " ")}
                    </Badge>
                  ))}
                {selectedCapabilities.reduce((sum, c) => sum + c.tools.length, 0) > 10 && (
                  <Badge variant="outline" className="text-xs">
                    +{selectedCapabilities.reduce((sum, c) => sum + c.tools.length, 0) - 10} more
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
