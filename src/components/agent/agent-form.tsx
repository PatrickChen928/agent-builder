"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { createAgent } from "@/lib/actions/agents";
import { Loader2, ArrowLeft, Bot, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

const agentSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
  systemPrompt: z.string().min(1, "System prompt is required"),
  provider: z.string(),
  model: z.string(),
  temperature: z.number().min(0).max(2),
  maxTokens: z.number().min(100).max(128000),
  reflectionEnabled: z.boolean(),
  reflectionMode: z.string(),
  maxIterations: z.number().min(1).max(10),
  qualityThreshold: z.number().min(1).max(10),
});

type AgentFormData = z.infer<typeof agentSchema>;

const modelOptions = {
  openai: [
    { value: "gpt-4o", label: "GPT-4o" },
    { value: "gpt-4o-mini", label: "GPT-4o Mini" },
    { value: "gpt-4-turbo", label: "GPT-4 Turbo" },
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
  ],
  anthropic: [
    { value: "claude-3-5-sonnet-latest", label: "Claude 3.5 Sonnet" },
    { value: "claude-3-opus-latest", label: "Claude 3 Opus" },
    { value: "claude-3-haiku-20240307", label: "Claude 3 Haiku" },
  ],
  ollama: [
    { value: "llama3.1", label: "Llama 3.1" },
    { value: "mistral", label: "Mistral" },
    { value: "codellama", label: "Code Llama" },
  ],
};

export function AgentForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AgentFormData>({
    resolver: zodResolver(agentSchema),
    defaultValues: {
      name: "",
      description: "",
      systemPrompt: "You are a helpful AI assistant.",
      provider: "openai",
      model: "gpt-4o",
      temperature: 0.7,
      maxTokens: 4096,
      reflectionEnabled: false,
      reflectionMode: "auto",
      maxIterations: 3,
      qualityThreshold: 7,
    },
  });

  const provider = form.watch("provider");
  const reflectionEnabled = form.watch("reflectionEnabled");

  const onSubmit = async (data: AgentFormData) => {
    setIsSubmitting(true);

    const result = await createAgent({
      name: data.name,
      description: data.description,
      systemPrompt: data.systemPrompt,
      modelConfig: {
        provider: data.provider,
        model: data.model,
        temperature: data.temperature,
        maxTokens: data.maxTokens,
      },
      reflectionConfig: {
        enabled: data.reflectionEnabled,
        mode: data.reflectionMode as "auto" | "on_failure" | "always",
        maxIterations: data.maxIterations,
        qualityThreshold: data.qualityThreshold,
        checkAspects: ["completeness", "accuracy"],
        recordTrace: true,
      },
    });

    setIsSubmitting(false);

    if (result?.error) {
      toast.error("Failed to create agent", {
        description: result.error,
      });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="basic">
            <Bot className="mr-2 h-4 w-4" />
            Basic
          </TabsTrigger>
          <TabsTrigger value="model">
            <Zap className="mr-2 h-4 w-4" />
            Model
          </TabsTrigger>
          <TabsTrigger value="reflection">
            <Sparkles className="mr-2 h-4 w-4" />
            Reflection
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Configure the basic settings for your agent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  placeholder="My AI Assistant"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="A brief description of what this agent does..."
                  rows={3}
                  {...form.register("description")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="systemPrompt">System Prompt *</Label>
                <Textarea
                  id="systemPrompt"
                  placeholder="You are a helpful AI assistant..."
                  rows={8}
                  className="font-mono text-sm"
                  {...form.register("systemPrompt")}
                />
                {form.formState.errors.systemPrompt && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.systemPrompt.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Define the personality, capabilities, and constraints of your agent
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="model" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Model Configuration</CardTitle>
              <CardDescription>
                Choose the LLM provider and configure model parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Provider</Label>
                  <Select
                    value={provider}
                    onValueChange={(value) => {
                      form.setValue("provider", value);
                      form.setValue("model", modelOptions[value as keyof typeof modelOptions][0].value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="anthropic">Anthropic</SelectItem>
                      <SelectItem value="ollama">Ollama (Local)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Model</Label>
                  <Select
                    value={form.watch("model")}
                    onValueChange={(value) => form.setValue("model", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {modelOptions[provider as keyof typeof modelOptions]?.map((model) => (
                        <SelectItem key={model.value} value={model.value}>
                          {model.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Temperature</Label>
                    <span className="text-sm text-muted-foreground">
                      {form.watch("temperature")}
                    </span>
                  </div>
                  <Slider
                    value={[form.watch("temperature")]}
                    onValueChange={([value]) => form.setValue("temperature", value)}
                    min={0}
                    max={2}
                    step={0.1}
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower values make output more focused, higher values more creative
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Max Tokens</Label>
                    <span className="text-sm text-muted-foreground">
                      {form.watch("maxTokens")}
                    </span>
                  </div>
                  <Slider
                    value={[form.watch("maxTokens")]}
                    onValueChange={([value]) => form.setValue("maxTokens", value)}
                    min={100}
                    max={128000}
                    step={100}
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximum number of tokens in the response
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reflection" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Reflection Settings</CardTitle>
              <CardDescription>
                Enable self-reflection for improved output quality
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Reflection</Label>
                  <p className="text-sm text-muted-foreground">
                    Agent will self-evaluate and improve its responses
                  </p>
                </div>
                <Switch
                  checked={reflectionEnabled}
                  onCheckedChange={(checked) => form.setValue("reflectionEnabled", checked)}
                />
              </div>

              {reflectionEnabled && (
                <>
                  <div className="space-y-2">
                    <Label>Reflection Mode</Label>
                    <Select
                      value={form.watch("reflectionMode")}
                      onValueChange={(value) => form.setValue("reflectionMode", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto (Based on quality)</SelectItem>
                        <SelectItem value="always">Always reflect</SelectItem>
                        <SelectItem value="on_failure">On failure only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Max Iterations</Label>
                      <span className="text-sm text-muted-foreground">
                        {form.watch("maxIterations")}
                      </span>
                    </div>
                    <Slider
                      value={[form.watch("maxIterations")]}
                      onValueChange={([value]) => form.setValue("maxIterations", value)}
                      min={1}
                      max={10}
                      step={1}
                    />
                    <p className="text-xs text-muted-foreground">
                      Maximum number of reflection iterations
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Quality Threshold</Label>
                      <span className="text-sm text-muted-foreground">
                        {form.watch("qualityThreshold")}/10
                      </span>
                    </div>
                    <Slider
                      value={[form.watch("qualityThreshold")]}
                      onValueChange={([value]) => form.setValue("qualityThreshold", value)}
                      min={1}
                      max={10}
                      step={1}
                    />
                    <p className="text-xs text-muted-foreground">
                      Minimum quality score to accept output (1-10)
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex items-center justify-end gap-4">
        <Button variant="outline" type="button" asChild>
          <Link href="/agents">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            "Create Agent"
          )}
        </Button>
      </div>
    </form>
  );
}
