import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { History } from "lucide-react";

export default function ExecutionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-heading tracking-tight">Executions</h1>
        <p className="text-muted-foreground mt-1">
          View execution history and logs
        </p>
      </div>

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
    </div>
  );
}
