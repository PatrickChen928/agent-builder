"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { History, Clock, Coins, Zap, CheckCircle2, XCircle, Loader2, Eye } from "lucide-react";
import { getExecutions, type Execution } from "@/lib/actions/executions";
import { formatDistanceToNow } from "date-fns";

export function ExecutionList() {
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExecution, setSelectedExecution] = useState<Execution | null>(null);

  useEffect(() => {
    loadExecutions();
  }, []);

  const loadExecutions = async () => {
    setLoading(true);
    const result = await getExecutions();
    if (result.data) {
      setExecutions(result.data);
    }
    setLoading(false);
  };

  const getStatusIcon = (status: Execution["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-destructive" />;
      case "running":
        return <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: Execution["status"]) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Completed</Badge>;
      case "failed":
        return <Badge variant="destructive">Failed</Badge>;
      case "running":
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Running</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (executions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="rounded-full bg-muted p-4 mb-4">
            <History className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2">No executions yet</h3>
          <p className="text-muted-foreground text-center max-w-sm">
            Run your agents to see execution history here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Total Runs</span>
            </div>
            <p className="text-2xl font-bold mt-1">{executions.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Total Tokens</span>
            </div>
            <p className="text-2xl font-bold mt-1">
              {executions.reduce((sum, e) => sum + (e.tokens_used || 0), 0).toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Total Cost</span>
            </div>
            <p className="text-2xl font-bold mt-1">
              ${executions.reduce((sum, e) => sum + (e.cost || 0), 0).toFixed(4)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Success Rate</span>
            </div>
            <p className="text-2xl font-bold mt-1">
              {(
                (executions.filter((e) => e.status === "completed").length / executions.length) *
                100
              ).toFixed(1)}
              %
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Execution List */}
      <Card>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            <div className="divide-y">
              {executions.map((execution) => (
                <div
                  key={execution.id}
                  className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    {getStatusIcon(execution.status)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">
                          {execution.agent?.name || "Unknown Agent"}
                        </span>
                        {getStatusBadge(execution.status)}
                      </div>
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {execution.input.substring(0, 100)}
                        {execution.input.length > 100 ? "..." : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 ml-4">
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground">
                        {formatDistanceToNow(new Date(execution.created_at), { addSuffix: true })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {execution.tokens_used.toLocaleString()} tokens • ${execution.cost.toFixed(4)}
                      </p>
                    </div>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedExecution(execution)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                        <DialogHeader>
                          <DialogTitle>Execution Details</DialogTitle>
                          <DialogDescription>
                            {execution.agent?.name} •{" "}
                            {new Date(execution.created_at).toLocaleString()}
                          </DialogDescription>
                        </DialogHeader>
                        <ScrollArea className="flex-1 mt-4">
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-medium text-sm mb-2">Input</h4>
                              <pre className="bg-muted p-3 rounded-lg text-sm whitespace-pre-wrap font-mono">
                                {execution.input}
                              </pre>
                            </div>
                            <div>
                              <h4 className="font-medium text-sm mb-2">Output</h4>
                              <pre className="bg-muted p-3 rounded-lg text-sm whitespace-pre-wrap font-mono">
                                {execution.output || "No output"}
                              </pre>
                            </div>
                            <div className="flex gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Status:</span>{" "}
                                {getStatusBadge(execution.status)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Tokens:</span>{" "}
                                {execution.tokens_used.toLocaleString()}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Cost:</span> $
                                {execution.cost.toFixed(4)}
                              </div>
                              <div>
                                <span className="text-muted-foreground">Duration:</span>{" "}
                                {execution.duration_ms}ms
                              </div>
                            </div>
                          </div>
                        </ScrollArea>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
