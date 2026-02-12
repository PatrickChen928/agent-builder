import { ExecutionList } from "@/components/execution/execution-list";

export default function ExecutionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-heading tracking-tight">Executions</h1>
        <p className="text-muted-foreground mt-1">View execution history and logs</p>
      </div>

      <ExecutionList />
    </div>
  );
}
