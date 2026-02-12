"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Agent, ModelConfig, ReflectionConfig } from "@/types/database";

export interface CreateAgentInput {
  name: string;
  description?: string;
  systemPrompt: string;
  modelConfig: ModelConfig;
  reflectionConfig?: ReflectionConfig;
}

export interface UpdateAgentInput extends Partial<CreateAgentInput> {
  id: string;
}

export async function createAgent(input: CreateAgentInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("agents")
    .insert({
      user_id: user.id,
      name: input.name,
      description: input.description || null,
      system_prompt: input.systemPrompt,
      model_config: input.modelConfig,
      reflection_config: input.reflectionConfig || {
        enabled: false,
        mode: "auto",
        maxIterations: 3,
        qualityThreshold: 7,
        checkAspects: ["completeness", "accuracy"],
        recordTrace: true,
      },
    })
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/agents");
  redirect(`/agents/${data.id}`);
}

export async function updateAgent(input: UpdateAgentInput) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const updateData: Record<string, unknown> = {};

  if (input.name !== undefined) updateData.name = input.name;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.systemPrompt !== undefined) updateData.system_prompt = input.systemPrompt;
  if (input.modelConfig !== undefined) updateData.model_config = input.modelConfig;
  if (input.reflectionConfig !== undefined) updateData.reflection_config = input.reflectionConfig;

  const { error } = await supabase
    .from("agents")
    .update(updateData)
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/agents/${input.id}`);
  revalidatePath("/agents");
  return { success: true };
}

export async function deleteAgent(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("agents")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/agents");
  redirect("/agents");
}

export async function getAgents(): Promise<{ data: Agent[]; error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { data: [], error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data || []) as Agent[], error: null };
}

export async function getAgent(id: string): Promise<{ data: Agent | null; error: string | null }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as Agent, error: null };
}

export async function duplicateAgent(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Unauthorized" };
  }

  // Get original agent
  const { data: original, error: fetchError } = await supabase
    .from("agents")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !original) {
    return { error: fetchError?.message || "Agent not found" };
  }

  // Create duplicate
  const { data, error } = await supabase
    .from("agents")
    .insert({
      user_id: user.id,
      name: `${original.name} (Copy)`,
      description: original.description,
      system_prompt: original.system_prompt,
      model_config: original.model_config,
      tools: original.tools,
      reflection_config: original.reflection_config,
      optimization_config: original.optimization_config,
    })
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/agents");
  return { data, error: null };
}
