import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ExecutionRequest {
  agentId: string;
  input: string;
  output: string;
  status: "completed" | "failed";
  tokensUsed: number;
  cost: number;
  durationMs: number;
  metadata?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: ExecutionRequest = await request.json();

    const { data, error } = await supabase
      .from("executions")
      .insert({
        agent_id: body.agentId,
        user_id: user.id,
        input: body.input,
        output: body.output,
        status: body.status,
        tokens_used: body.tokensUsed,
        cost: body.cost,
        duration_ms: body.durationMs,
        metadata: body.metadata || {},
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to save execution:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Execution API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
