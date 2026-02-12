import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getAgents } from "@/lib/actions/agents";
import { Plus, Bot, MoreHorizontal, Play, Settings, Copy, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AgentActions } from "@/components/agent/agent-actions";

function AgentCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-8 w-8 rounded-md" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
        </div>
      </CardContent>
    </Card>
  );
}

async function AgentsList() {
  const { data: agents, error } = await getAgents();

  if (error) {
    return (
      <Card className="col-span-full">
        <CardContent className="flex flex-col items-center justify-center py-10">
          <p className="text-muted-foreground">Failed to load agents</p>
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!agents || agents.length === 0) {
    return (
      <Card className="col-span-full">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="rounded-full bg-muted p-4 mb-4">
            <Bot className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2">No agents yet</h3>
          <p className="text-muted-foreground text-center mb-6 max-w-sm">
            Create your first AI agent to get started. You can configure the model, prompts, and tools.
          </p>
          <Button asChild>
            <Link href="/agents/new">
              <Plus className="mr-2 h-4 w-4" />
              Create Agent
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {agents.map((agent) => {
        const modelConfig = agent.model_config as { provider?: string; model?: string };
        const reflectionConfig = agent.reflection_config as { enabled?: boolean };

        return (
          <Card key={agent.id} className="group hover:border-primary/50 transition-colors">
            <CardHeader>
              <div className="flex items-start justify-between">
                <Link href={`/agents/${agent.id}`} className="flex-1">
                  <CardTitle className="text-lg group-hover:text-primary transition-colors cursor-pointer">
                    {agent.name}
                  </CardTitle>
                  <CardDescription className="mt-1 line-clamp-2">
                    {agent.description || "No description"}
                  </CardDescription>
                </Link>
                <AgentActions agentId={agent.id} agentName={agent.name} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  {modelConfig?.provider || "openai"} / {modelConfig?.model || "gpt-4o"}
                </Badge>
                {reflectionConfig?.enabled && (
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    Reflection
                  </Badge>
                )}
                <Badge variant="outline">v{agent.version}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Updated {new Date(agent.updated_at).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </>
  );
}

export default function AgentsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-heading tracking-tight">Agents</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage your AI agents
          </p>
        </div>
        <Button asChild>
          <Link href="/agents/new">
            <Plus className="mr-2 h-4 w-4" />
            New Agent
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Suspense
          fallback={
            <>
              <AgentCardSkeleton />
              <AgentCardSkeleton />
              <AgentCardSkeleton />
            </>
          }
        >
          <AgentsList />
        </Suspense>
      </div>
    </div>
  );
}
