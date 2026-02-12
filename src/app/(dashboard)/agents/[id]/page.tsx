import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { getAgent } from "@/lib/actions/agents";
import { AgentDetail } from "@/components/agent/agent-detail";

interface AgentPageProps {
  params: Promise<{ id: string }>;
}

export default async function AgentPage({ params }: AgentPageProps) {
  const { id } = await params;
  const { data: agent, error } = await getAgent(id);

  if (error || !agent) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/agents">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold font-heading tracking-tight">{agent.name}</h1>
          <p className="text-muted-foreground mt-1">
            {agent.description || "No description"}
          </p>
        </div>
      </div>

      <AgentDetail agent={agent} />
    </div>
  );
}
