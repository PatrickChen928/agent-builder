"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Circle,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import type {
  ExecutionV2,
  ExecutionTrace,
  ExecutionEvent,
  ExecutionNodeStatus,
} from "@/types/agent-v2";

interface ExecutionReplayProps {
  execution: ExecutionV2;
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

export function ExecutionReplay({ execution }: ExecutionReplayProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // 计算总时长
  const totalDuration = execution.stats.total_duration_ms;

  // 根据当前时间计算节点状态
  const getNodeStatusAtTime = useCallback(
    (nodeId: string, time: number): ExecutionNodeStatus => {
      const trace = execution.trace.find((t) => t.node_id === nodeId);
      if (!trace) return "pending";

      const startTime = trace.started_at
        ? new Date(trace.started_at).getTime() -
          new Date(execution.created_at).getTime()
        : 0;
      const endTime = trace.completed_at
        ? new Date(trace.completed_at).getTime() -
          new Date(execution.created_at).getTime()
        : startTime + trace.duration_ms;

      if (time < startTime) return "pending";
      if (time >= startTime && time < endTime) return "running";
      return trace.status;
    },
    [execution]
  );

  // 获取当前时间点的活跃节点
  const getActiveTraces = useCallback((): ExecutionTrace[] => {
    return execution.trace.filter((trace) => {
      const startTime = trace.started_at
        ? new Date(trace.started_at).getTime() -
          new Date(execution.created_at).getTime()
        : 0;
      const endTime = trace.completed_at
        ? new Date(trace.completed_at).getTime() -
          new Date(execution.created_at).getTime()
        : startTime + trace.duration_ms;

      return currentTime >= startTime && currentTime <= endTime;
    });
  }, [execution, currentTime]);

  // 播放控制
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          const next = prev + 100 * playbackSpeed;
          if (next >= totalDuration) {
            setIsPlaying(false);
            return totalDuration;
          }
          return next;
        });
      }, 100);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, playbackSpeed, totalDuration]);

  const handlePlayPause = () => {
    if (currentTime >= totalDuration) {
      setCurrentTime(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleStepBack = () => {
    setCurrentTime((prev) => Math.max(0, prev - 1000));
  };

  const handleStepForward = () => {
    setCurrentTime((prev) => Math.min(totalDuration, prev + 1000));
  };

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  const activeTraces = getActiveTraces();
  const selectedTrace = selectedNodeId
    ? execution.trace.find((t) => t.node_id === selectedNodeId)
    : null;

  return (
    <div className="space-y-4">
      {/* 播放控制条 */}
      <Card>
        <CardContent className="pt-4">
          <div className="space-y-4">
            {/* 时间轴 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {formatTime(currentTime)}
                </span>
                <span className="text-muted-foreground">
                  {formatTime(totalDuration)}
                </span>
              </div>
              <Slider
                value={[currentTime]}
                max={totalDuration}
                step={100}
                onValueChange={([value]) => setCurrentTime(value)}
                className="cursor-pointer"
              />
            </div>

            {/* 控制按钮 */}
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="icon" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={handleStepBack}>
                <SkipBack className="h-4 w-4" />
              </Button>
              <Button size="icon" onClick={handlePlayPause}>
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>
              <Button variant="outline" size="icon" onClick={handleStepForward}>
                <SkipForward className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2 ml-4">
                <span className="text-sm text-muted-foreground">速度:</span>
                {[0.5, 1, 2, 4].map((speed) => (
                  <Button
                    key={speed}
                    variant={playbackSpeed === speed ? "default" : "outline"}
                    size="sm"
                    onClick={() => setPlaybackSpeed(speed)}
                    className="px-2"
                  >
                    {speed}x
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {/* 执行流程图 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">执行流程</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {execution.plan.nodes.map((node) => {
                const status = getNodeStatusAtTime(node.id, currentTime);
                const config = statusConfig[status];
                const trace = execution.trace.find((t) => t.node_id === node.id);
                const isSelected = selectedNodeId === node.id;

                return (
                  <div
                    key={node.id}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg transition-all cursor-pointer",
                      config.bgColor,
                      isSelected && "ring-2 ring-primary",
                      status === "running" && "ring-2 ring-blue-400"
                    )}
                    onClick={() => setSelectedNodeId(node.id)}
                  >
                    <span className={config.color}>{config.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{node.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {node.description}
                      </p>
                    </div>
                    {trace && status === "completed" && (
                      <Badge variant="secondary" className="text-xs">
                        {trace.duration_ms}ms
                      </Badge>
                    )}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* 详情面板 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {selectedTrace ? `节点详情: ${selectedTrace.node_id}` : "节点详情"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedTrace ? (
              <ScrollArea className="h-[300px]">
                <div className="space-y-4">
                  {/* 状态信息 */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">状态:</span>
                      <Badge
                        variant={
                          selectedTrace.status === "completed"
                            ? "default"
                            : selectedTrace.status === "failed"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {selectedTrace.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">耗时:</span>
                      <span className="text-sm">{selectedTrace.duration_ms}ms</span>
                    </div>
                    {selectedTrace.tool_used && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">工具:</span>
                        <Badge variant="outline">{selectedTrace.tool_used}</Badge>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Tokens:</span>
                      <span className="text-sm">{selectedTrace.tokens_used}</span>
                    </div>
                  </div>

                  {/* 输入 */}
                  <div className="space-y-1">
                    <p className="text-sm font-medium">输入:</p>
                    <pre className="text-xs bg-muted p-2 rounded-lg overflow-x-auto max-h-[100px]">
                      {JSON.stringify(selectedTrace.input, null, 2)}
                    </pre>
                  </div>

                  {/* 输出 */}
                  <div className="space-y-1">
                    <p className="text-sm font-medium">输出:</p>
                    <pre className="text-xs bg-muted p-2 rounded-lg overflow-x-auto max-h-[100px]">
                      {typeof selectedTrace.output === "string"
                        ? selectedTrace.output
                        : JSON.stringify(selectedTrace.output, null, 2)}
                    </pre>
                  </div>

                  {/* 错误 */}
                  {selectedTrace.error && (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-destructive">错误:</p>
                      <pre className="text-xs bg-destructive/10 text-destructive p-2 rounded-lg">
                        {selectedTrace.error}
                      </pre>
                    </div>
                  )}
                </div>
              </ScrollArea>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <p>点击左侧节点查看详情</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 当前活跃节点 */}
      {activeTraces.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              当前执行中 ({activeTraces.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {activeTraces.map((trace) => (
                <Badge
                  key={trace.node_id}
                  variant="secondary"
                  className="gap-1 cursor-pointer"
                  onClick={() => setSelectedNodeId(trace.node_id)}
                >
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {trace.node_id}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 统计信息 */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{execution.plan.nodes.length}</div>
            <p className="text-xs text-muted-foreground">总步骤</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">
              {execution.trace.filter((t) => t.status === "completed").length}
            </div>
            <p className="text-xs text-muted-foreground">已完成</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{execution.stats.total_tokens}</div>
            <p className="text-xs text-muted-foreground">Tokens</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">
              {Math.round(execution.stats.parallel_efficiency * 100)}%
            </div>
            <p className="text-xs text-muted-foreground">并行效率</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
