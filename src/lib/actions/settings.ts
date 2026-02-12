"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export interface ApiKeySettings {
  openai_key?: string;
  anthropic_key?: string;
  ollama_url?: string;
}

export async function getApiKeys(): Promise<{ data: ApiKeySettings | null; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { data: null, error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("settings")
    .eq("id", user.id)
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const settings = (data?.settings as any) || {};
  return {
    data: {
      openai_key: settings.openai_key ? "••••••••" + settings.openai_key.slice(-4) : undefined,
      anthropic_key: settings.anthropic_key ? "••••••••" + settings.anthropic_key.slice(-4) : undefined,
      ollama_url: settings.ollama_url,
    },
    error: null,
  };
}

export async function saveApiKey(
  provider: "openai" | "anthropic" | "ollama",
  value: string
): Promise<{ success: boolean; error: string | null }> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Unauthorized" };
  }

  // Get current settings
  const { data: profile } = await supabase
    .from("profiles")
    .select("settings")
    .eq("id", user.id)
    .single();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const currentSettings = (profile?.settings as any) || {};

  // Update the specific key
  const keyMap: Record<string, string> = {
    openai: "openai_key",
    anthropic: "anthropic_key",
    ollama: "ollama_url",
  };

  const updatedSettings = {
    ...currentSettings,
    [keyMap[provider]]: value,
  };

  const { error } = await supabase
    .from("profiles")
    .update({ settings: updatedSettings })
    .eq("id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/settings");
  return { success: true, error: null };
}

export async function getDecryptedApiKey(
  provider: "openai" | "anthropic"
): Promise<string | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data } = await supabase
    .from("profiles")
    .select("settings")
    .eq("id", user.id)
    .single();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const settings = (data?.settings as any) || {};
  const keyMap: Record<string, string> = {
    openai: "openai_key",
    anthropic: "anthropic_key",
  };

  return settings[keyMap[provider]] || null;
}
