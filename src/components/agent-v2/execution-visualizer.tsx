"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Circle,
  Loader2,
  XCircle,
  RefreshCw,
  Clock,
  Zap,
  ArrowRight,
} from "lucide-react";
import type {
  ExecutionPlan,
  ExecutionTrace,
  ExecutionEvent,
  ExecutionNodeStatus,
} from "@/types/agent-v2";

interface ExecutionVisualizerProps {
  plan: ExecutionPlan | null;
  traces: ExecutionTrace[];
  events: ExecutionEvent[];
  isRunning: boolean;
}

const statusConfig: Record<
  ExecutionNodeStatus,
  { icon: React.ReactNode; color: string; bgColor: string }
> = {
  pending: {
    icon: <Circle className="h-4 w-4" />,
    color: "text-muted-foreground",
    bgColor: "bg-muted",
  },
  running: {
    icon: <Loader2 className="h-4 w-4 animate-spin" />,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
  },
  completed: {
    icon: <CheckCircle2 className="h-4 w-4" />,
    color: "text-green-600",
    bgColor: "bg-green-100",
  },
  failed: {
    icon: <XCircle className="h-4 w-4" />,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
  },
  optimizing: {
    icon: <RefreshCw className="h-4 w-4 animate-spin" />,
    color: "text-orange-600",
    bgColor: "bg-orange-100",
  },
};

export function ExecutionVisualizer({
  plan,
  traces,
  events,
  isRunning,
}: ExecutionVisualizerProps) {
  const [logs, setLogs] = useState<{ time: string; message: string }[]>([]);

  // 更新日志
  useEffect(() => {
    const newLogs = events
      .filter(
        (e) =>
          e.type === "node_started" ||
          e.type === "node_completed" ||
          e.type === "node_failed" ||
          e.type === "optimization_started"
      )
      .map((e) => {
        const time = new Date().toLocaleTimeString();
        switch (e.type) {
          case "node_started":
            return { time, message: `开始执行: ${e.node_id}` };
          case "node_completed":
            return { time, message: `完成: ${e.node_id} (${e.duration_ms}ms)` };
          case "node_failed":
            return { time, message: `失败: ${e.node_id} - ${e.error}` };
          case "optimization_started":
            return { time, message: `优化中: ${e.reason}` };
          default:
            return { time, message: "" };
        }
      })
      .filter((l) => l.message);

    setLogs(newLogs);
  }, [events]);

  // 计算节点状态
  const nodeStatuses = useMemo(() => {
    const statuses = new Map<string, ExecutionNodeStatus>();
    plan?.nodes.forEach((node) => statuses.set(node.id, "pending"));
    traces.forEach((trace) => statuses.set(trace.node_id, trace.status));
    return statuses;
  }, [plan, traces]);

  // 计算层级布局
  const layout = useMemo(() => {
    if (!plan) return { levels: [], nodePositions: new Map() };

    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    plan.nodes.forEach((node) => {
      inDegree.set(node.id, 0);
      adjacency.set(node.id, []);
    });

    plan.edges.forEach((edge) => {
      inDegree.set(edge.to, (inDegree.get(edge.to) || 0) + 1);
      adjacency.get(edge.from)?.push(edge.to);
    });

    // 拓扑排序分层
    const levels: string[][] = [];
    const visited = new Set<string>();

    while (visited.size < plan.nodes.length) {
      const level: string[] = [];
      plan.nodes.forEach((node) => {
        if (!visited.has(node.id) && inDegree.get(node.id) === 0) {
          level.push(node.id);
        }
      });

      if (level.length === 0) break;

      levels.push(level);
      level.forEach((nodeId) => {
        visited.add(nodeId);
        adjacency.get(nodeId)?.forEach((nextId) => {
          inDegree.set(nextId, (inDegree.get(nextId) || 1) - 1);
        });
      });
    }

    const nodePositions = new Map<string, { level: number; index: number }>();
    levels.forEach((level, levelIndex) => {
      level.forEach((nodeId, index) => {
        nodePositions.set(nodeId, { level: levelIndex, index });
      });
    });

    return { levels, nodePositions };
  }, [plan]);

  // 计算统计信息
  const stats = useMemo(() => {
    const completed = traces.filter((t) => t.status === "completed").length;
    const total = plan?.nodes.length || 0;
    const totalDuration = traces.reduce((sum, t) => sum + t.duration_ms, 0);
    const totalTokens = traces.reduce((sum, t) => sum + t.tokens_used, 0);

    return { completed, total, totalDuration, totalTokens };
  }, [plan, traces]);

  if (!plan) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>等待执行计划...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* 统计信息 */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">
              {stats.completed}/{stats.total}
            </div>
            <p className="text-xs text-muted-foreground">完成步骤</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.totalDuration}ms</div>
            <p className="text-xs text-muted-foreground">总耗时</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.totalTokens}</div>
            <p className="text-xs text-muted-foreground">Tokens</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold flex items-center gap-1">
              {isRunning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  运行中
                </>
              ) : (
                "已完成"
              )}
            </div>
            <p className="text-xs text-muted-foreground">状态</p>
          </CardContent>
        </Card>
      </div>

      {/* 执行流程图 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4" />
            执行流程
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {layout.levels.map((level, levelIndex) => (
              <div key={levelIndex} className="flex items-center gap-4">
                {/* 层级指示 */}
                {levelIndex > 0 && (
                  <div className="flex justify-center w-full -mt-2 -mb-2">
                    <ArrowRight className="h-4 w-4 text-muted-foreground rotate-90" />
                  </div>
                )}

                {/* 该层的节点 */}
                <div className="flex flex-wrap gap-3 justify-center w-full">
                  {level.map((nodeId) => {
                    const node = plan.nodes.find((n) => n.id === nodeId);
                    const status = nodeStatuses.get(nodeId) || "pending";
                    const config = statusConfig[status];
                    const trace = traces.find((t) => t.node_id === nodeId);

                    return (
                      <div
                        key={nodeId}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all",
                          config.bgColor,
                          status === "running" && "ring-2 ring-blue-400 ring-offset-2"
                        )}
                      >
                        <span className={config.color}>{config.icon}</span>
                        <div>
                          <p className="font-medium text-sm">{node?.name || nodeId}</p>
                          {trace && status === "completed" && (
                            <p className="text-xs text-muted-foreground">
                              {trace.duration_ms}ms
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 实时日志 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">实时日志</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[150px]">
            <div className="space-y-1 font-mono text-sm">
              {logs.length === 0 ? (
                <p className="text-muted-foreground">等待执行...</p>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="flex gap-2">
                    <span className="text-muted-foreground">{log.time}</span>
                    <span>{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
