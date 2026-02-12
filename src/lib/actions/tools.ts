"use server";

import { createClient } from "@/lib/supabase/server";
import { getToolRegistry, type ToolDefinition } from "@/lib/tools";
import { revalidatePath } from "next/cache";

export interface ToolInfo {
  id: string;
  name: string;
  description: string;
  category: ToolDefinition["category"];
  enabled: boolean;
  parameters: ToolDefinition["parameters"];
}

export async function getAvailableTools(): Promise<{ data: ToolInfo[]; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { data: [], error: "Unauthorized" };
  }

  const registry = getToolRegistry();
  const tools = registry.getAll();

  // Get user's custom tool settings from database
  const { data: userTools } = await supabase
    .from("tools")
    .select("*")
    .eq("user_id", user.id);

  const toolInfos: ToolInfo[] = tools.map((tool) => {
    // Check if user has custom settings for this tool
    const userTool = userTools?.find((ut) => ut.tool_id === tool.id);
    return {
      id: tool.id,
      name: tool.name,
      description: tool.description,
      category: tool.category,
      enabled: userTool?.enabled ?? tool.enabled,
      parameters: tool.parameters,
    };
  });

  return { data: toolInfos, error: null };
}

export async function toggleTool(
  toolId: string,
  enabled: boolean
): Promise<{ success: boolean; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized" };
  }

  // Upsert user's tool setting
  const { error } = await supabase.from("tools").upsert(
    {
      user_id: user.id,
      tool_id: toolId,
      enabled,
      config: {},
    },
    {
      onConflict: "user_id,tool_id",
    }
  );

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/tools");
  return { success: true, error: null };
}

export async function getAgentTools(
  agentId: string
): Promise<{ data: string[]; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { data: [], error: "Unauthorized" };
  }

  const { data: agent, error } = await supabase
    .from("agents")
    .select("tools")
    .eq("id", agentId)
    .eq("user_id", user.id)
    .single();

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (agent?.tools as string[]) || [], error: null };
}

export async function updateAgentTools(
  agentId: string,
  toolIds: string[]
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
    .from("agents")
    .update({ tools: toolIds })
    .eq("id", agentId)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/agents/${agentId}`);
  return { success: true, error: null };
}
