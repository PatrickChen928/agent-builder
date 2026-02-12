"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export interface Execution {
  id: string;
  agent_id: string;
  user_id: string;
  input: string;
  output: string;
  status: "pending" | "running" | "completed" | "failed";
  tokens_used: number;
  cost: number;
  duration_ms: number;
  metadata: Record<string, unknown>;
  created_at: string;
  agent?: {
    name: string;
  };
}

export async function getExecutions(
  limit = 50,
  agentId?: string
): Promise<{ data: Execution[]; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { data: [], error: "Unauthorized" };
  }

  let query = supabase
    .from("executions")
    .select("*, agent:agents(name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (agentId) {
    query = query.eq("agent_id", agentId);
  }

  const { data, error } = await query;

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: data as Execution[], error: null };
}

export async function createExecution(
  agentId: string,
  input: string
): Promise<{ data: Execution | null; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { data: null, error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("executions")
    .insert({
      agent_id: agentId,
      user_id: user.id,
      input,
      output: "",
      status: "pending",
      tokens_used: 0,
      cost: 0,
      duration_ms: 0,
      metadata: {},
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Execution, error: null };
}

export async function updateExecution(
  executionId: string,
  updates: Partial<Pick<Execution, "output" | "status" | "tokens_used" | "cost" | "duration_ms" | "metadata">>
): Promise<{ success: boolean; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("executions")
    .update(updates)
    .eq("id", executionId)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/executions");
  return { success: true, error: null };
}

export async function getExecutionStats(): Promise<{
  data: {
    totalExecutions: number;
    totalTokens: number;
    totalCost: number;
    successRate: number;
  } | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { data: null, error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("executions")
    .select("status, tokens_used, cost")
    .eq("user_id", user.id);

  if (error) {
    return { data: null, error: error.message };
  }

  const totalExecutions = data.length;
  const totalTokens = data.reduce((sum, e) => sum + (e.tokens_used || 0), 0);
  const totalCost = data.reduce((sum, e) => sum + (e.cost || 0), 0);
  const successCount = data.filter((e) => e.status === "completed").length;
  const successRate = totalExecutions > 0 ? (successCount / totalExecutions) * 100 : 0;

  return {
    data: {
      totalExecutions,
      totalTokens,
      totalCost,
      successRate,
    },
    error: null,
  };
}
