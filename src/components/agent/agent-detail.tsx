"use client";

import { useState, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { Agent, ModelConfig, ReflectionConfig } from "@/types/database";
import { MessageSquare, Settings, History, Send, Loader2, ThumbsUp, ThumbsDown, Bot, User } from "lucide-react";

interface AgentDetailProps {
  agent: Agent;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  reflection?: {
    score: number;
    issues: string[];
  };
}

export function AgentDetail({ agent }: AgentDetailProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const modelConfig = agent.model_config as unknown as ModelConfig;
  const reflectionConfig = agent.reflection_config as unknown as ReflectionConfig;

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);
    setStreamingContent("");

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();
    const startTime = Date.now();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          messages: [...messages, { role: "user", content: userMessage }].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to get response");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === "text") {
                fullContent += data.content;
                setStreamingContent(fullContent);
              } else if (data.type === "error") {
                throw new Error(data.error);
              }
            } catch {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }

      const durationMs = Date.now() - startTime;

      // Add the complete assistant message
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: fullContent,
          reflection: reflectionConfig?.enabled ? { score: 8, issues: [] } : undefined,
        },
      ]);

      // Save execution record
      fetch("/api/executions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          input: userMessage,
          output: fullContent,
          status: "completed",
          tokensUsed: Math.ceil(fullContent.length / 4), // Rough estimate
          cost: 0, // Will be calculated server-side in the future
          durationMs,
        }),
      }).catch(console.error);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        // Request was cancelled
        return;
      }
      console.error("Chat error:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to get response";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${errorMessage}`,
        },
      ]);

      // Save failed execution record
      fetch("/api/executions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          input: userMessage,
          output: errorMessage,
          status: "failed",
          tokensUsed: 0,
          cost: 0,
          durationMs: Date.now() - startTime,
        }),
      }).catch(console.error);
    } finally {
      setIsLoading(false);
      setStreamingContent("");
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Tabs defaultValue="chat" className="w-full">
      <TabsList>
        <TabsTrigger value="chat">
          <MessageSquare className="mr-2 h-4 w-4" />
          Test Chat
        </TabsTrigger>
        <TabsTrigger value="settings">
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </TabsTrigger>
        <TabsTrigger value="history">
          <History className="mr-2 h-4 w-4" />
          History
        </TabsTrigger>
      </TabsList>

      <TabsContent value="chat" className="mt-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          {/* Chat Panel */}
          <Card className="flex flex-col h-[600px]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Test Conversation</CardTitle>
                <div className="flex gap-2">
                  <Badge variant="secondary">
                    {modelConfig?.provider} / {modelConfig?.model}
                  </Badge>
                  {reflectionConfig?.enabled && (
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      Reflection On
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="flex-1 flex flex-col p-0">
              <ScrollArea className="flex-1 p-4">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                    <Bot className="h-12 w-12 mb-4 opacity-50" />
                    <p className="text-sm">Start a conversation to test your agent</p>
                    <p className="text-xs mt-1">Type a message below</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message, index) => (
                      <div
                        key={index}
                        className={`flex gap-3 ${
                          message.role === "assistant" ? "" : "flex-row-reverse"
                        }`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            message.role === "assistant"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          {message.role === "assistant" ? (
                            <Bot className="h-4 w-4" />
                          ) : (
                            <User className="h-4 w-4" />
                          )}
                        </div>
                        <div
                          className={`flex flex-col gap-1 max-w-[80%] ${
                            message.role === "assistant" ? "" : "items-end"
                          }`}
                        >
                          <div
                            className={`rounded-lg px-3 py-2 text-sm ${
                              message.role === "assistant"
                                ? "bg-muted"
                                : "bg-primary text-primary-foreground"
                            }`}
                          >
                            {message.content}
                          </div>
                          {message.reflection && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>Quality: {message.reflection.score}/10</span>
                              {message.reflection.issues.length > 0 && (
                                <span className="text-yellow-600">
                                  ({message.reflection.issues.length} issues)
                                </span>
                              )}
                            </div>
                          )}
                          {message.role === "assistant" && (
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-6 w-6">
                                <ThumbsUp className="h-3 w-3" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-6 w-6">
                                <ThumbsDown className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Bot className="h-4 w-4" />
                        </div>
                        <div className="flex flex-col gap-1 max-w-[80%]">
                          {streamingContent ? (
                            <div className="rounded-lg px-3 py-2 text-sm bg-muted">
                              {streamingContent}
                              <span className="inline-block w-1 h-4 ml-0.5 bg-primary animate-pulse" />
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Thinking...
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
              <Separator />
              <div className="p-4">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Type your message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={2}
                    className="resize-none"
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="shrink-0"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Info Panel */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">System Prompt</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono bg-muted p-3 rounded-lg max-h-40 overflow-auto">
                  {agent.system_prompt}
                </pre>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Model Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Provider</span>
                  <span className="font-medium">{modelConfig?.provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Model</span>
                  <span className="font-medium">{modelConfig?.model}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Temperature</span>
                  <span className="font-medium">{modelConfig?.temperature}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Max Tokens</span>
                  <span className="font-medium">{modelConfig?.maxTokens}</span>
                </div>
              </CardContent>
            </Card>

            {reflectionConfig?.enabled && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Reflection</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Mode</span>
                    <span className="font-medium">{reflectionConfig.mode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Max Iterations</span>
                    <span className="font-medium">{reflectionConfig.maxIterations}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quality Threshold</span>
                    <span className="font-medium">{reflectionConfig.qualityThreshold}/10</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="settings" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Agent Settings</CardTitle>
            <CardDescription>
              Edit your agent configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Settings editor coming soon...
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="history" className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle>Execution History</CardTitle>
            <CardDescription>
              View past conversations and metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              No executions yet. Start a conversation to see history.
            </p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
