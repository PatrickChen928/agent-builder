import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getExecutionEngine } from "@/lib/execution";
import type { Message } from "@/lib/llm/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequest {
  agentId: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body: ChatRequest = await request.json();
    const { agentId, messages } = body;

    if (!agentId || !messages) {
      return new Response(
        JSON.stringify({ error: "Missing agentId or messages" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Fetch agent configuration
    const { data: agent, error: agentError } = await supabase
      .from("agents")
      .select("*")
      .eq("id", agentId)
      .eq("user_id", user.id)
      .single();

    if (agentError || !agent) {
      return new Response(JSON.stringify({ error: "Agent not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Fetch user's API keys from profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("settings")
      .eq("id", user.id)
      .single();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userSettings = (profile?.settings as any) || {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const modelConfig = agent.model_config as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const reflectionConfig = agent.reflection_config as any;

    // Determine which API key to use based on provider
    const provider = modelConfig?.provider || "openai";
    let apiKey = modelConfig?.apiKey;

    if (!apiKey) {
      if (provider === "openai") {
        apiKey = userSettings.openai_key || process.env.OPENAI_API_KEY;
      } else if (provider === "anthropic") {
        apiKey = userSettings.anthropic_key || process.env.ANTHROPIC_API_KEY;
      }
    }

    if (!apiKey && provider !== "ollama") {
      return new Response(
        JSON.stringify({
          error: `No API key configured for ${provider}. Please add your API key in Settings.`,
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const engine = getExecutionEngine();

    // Create streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const formattedMessages: Message[] = messages.map((m) => ({
            role: m.role,
            content: m.content,
          }));

          const streamGenerator = engine.executeStream(formattedMessages, {
            agentId,
            userId: user.id,
            systemPrompt: agent.system_prompt || "You are a helpful assistant.",
            modelConfig: {
              provider,
              model: modelConfig?.model || "gpt-4o-mini",
              apiKey,
              baseUrl: modelConfig?.baseUrl || (provider === "ollama" ? userSettings.ollama_url : undefined),
              temperature: modelConfig?.temperature ?? 0.7,
              maxTokens: modelConfig?.maxTokens ?? 2048,
            },
            reflectionEnabled: reflectionConfig?.enabled || false,
            reflectionDepth: reflectionConfig?.depth || 1,
          });

          for await (const chunk of streamGenerator) {
            if (chunk.type === "text") {
              const data = JSON.stringify({ type: "text", content: chunk.content });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            } else if (chunk.type === "done") {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`));
            }
          }

          controller.close();
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "error", error: errorMessage })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Internal server error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
