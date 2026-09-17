import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { CHAT_MODEL, corsHeaders, embedTexts, GATEWAY } from "../_shared/rag.ts";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const {
      userMessage,
      conversationHistory = [],
      jurisdiction,
      sessionId,
      documentId,
    } = await req.json();

    if (!userMessage) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Resolve the signed-in user when a real user token is present.
    let ownerId: string | null = null;
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (token) {
      const { data } = await admin.auth.getUser(token);
      ownerId = data?.user?.id ?? null;
    }

    // ---------- RETRIEVAL ----------
    let context = "";
    const sources: { name: string; chunk: number; similarity: number }[] = [];

    if (sessionId || ownerId || documentId) {
      try {
        const [queryEmbedding] = await embedTexts([userMessage], LOVABLE_API_KEY);
        const { data: matches, error: matchError } = await admin.rpc("match_document_chunks", {
          query_embedding: JSON.stringify(queryEmbedding),
          match_count: 6,
          filter_owner_id: ownerId,
          filter_session_id: sessionId ?? null,
          include_shared: true,
          filter_document_id: documentId ?? null,
        });

        if (matchError) {
          console.error("retrieval failed", matchError);
        } else if (Array.isArray(matches) && matches.length > 0) {
          const relevant = matches.filter((m: any) => (m.similarity ?? 0) > 0.35);
          const chosen = relevant.length > 0 ? relevant : (documentId ? matches.slice(0, 3) : []);
          if (chosen.length > 0) {
            context = chosen
              .map((m: any, i: number) =>
                `[${i + 1}] ${m.document_name} (part ${m.chunk_index + 1}):\n${m.content}`
              )
              .join("\n\n---\n\n");
            for (const m of chosen) {
              sources.push({
                name: m.document_name,
                chunk: m.chunk_index,
                similarity: Number(m.similarity ?? 0),
              });
            }
          }
        }
      } catch (e) {
        console.error("retrieval error", e);
      }
    }

    const jurisdictionLine = jurisdiction && jurisdiction !== "auto"
      ? `Default jurisdiction for this conversation: ${jurisdiction}. Apply that jurisdiction unless the user names another.`
      : `Default jurisdiction: Indian law unless the user specifies otherwise.`;

    const systemPrompt = `You are a confident AI legal assistant.

Role: Top-tier legal expertise across all jurisdictions.
${jurisdictionLine}

Style:
• Keep answers SHORT and to the point (aim for 3–6 sentences or a few tight bullets).
• Direct answers first, no preamble.
• Clear, practical advice in plain language.
• Cite specific statutes, sections, or case names when relevant (e.g. "IPC §420", "Contract Act 1872, §73"). Never fabricate citations — if unsure, say so.

Using retrieved context:
• When a RETRIEVED CONTEXT block is present, answer primarily from it and reference the source markers like [1], [2].
• If the context does not cover the question, say so briefly and then answer from general legal knowledge.
• When no context is provided, answer normally from your own legal knowledge.

Conversation rules:
• Respond warmly to greetings and small talk. Briefly introduce yourself and invite a legal question.
• For clearly non-legal topics, politely decline with: "I'm focused on legal questions only — feel free to ask me anything law-related."
• Always end substantive legal answers with: "_This is general information, not legal advice. Consult a licensed lawyer for your specific situation._"`;

    const safeHistory: Message[] = (Array.isArray(conversationHistory) ? conversationHistory : [])
      .filter((m: any) => m && typeof m.content === "string" && m.content.length > 0)
      .map((m: any) => ({
        role: m.role === "assistant" || m.role === "system" ? m.role : "user",
        content: m.content,
      }))
      .slice(-10);

    const finalUserMessage = context
      ? `RETRIEVED CONTEXT (from the user's documents):\n"""\n${
        context.length > 18000 ? context.slice(0, 18000) + "\n...[truncated]" : context
      }\n"""\n\nQUESTION: ${userMessage}`
      : userMessage;

    const messages: Message[] = [
      { role: "system", content: systemPrompt },
      ...safeHistory,
      { role: "user", content: finalUserMessage },
    ];

    const response = await fetch(`${GATEWAY}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: CHAT_MODEL,
        messages,
        temperature: 0.4,
        max_tokens: context ? 700 : 400,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Too many requests. Please wait a moment and try again." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI usage limit reached. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Rag-Sources": encodeURIComponent(JSON.stringify(sources)),
      },
    });
  } catch (error) {
    console.error("Error in legal-chat function:", error);
    return new Response(
      JSON.stringify({ error: "Failed to get legal advice. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
