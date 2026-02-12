import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { AgentForm } from "@/components/agent/agent-form";

export default function NewAgentPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/agents">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold font-heading tracking-tight">Create Agent</h1>
          <p className="text-muted-foreground mt-1">
            Configure your new AI agent
          </p>
        </div>
      </div>

      <div className="max-w-3xl">
        <AgentForm />
      </div>
    </div>
  );
}
