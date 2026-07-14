import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { extractText, getDocumentProxy } from "npm:unpdf@0.12.1";
import mammoth from "npm:mammoth@1.8.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface FileData {
  name: string;
  url: string;
  size: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userMessage, conversationHistory = [], fileData, jurisdiction } = await req.json();
    
    if (!userMessage) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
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
• Clear, practical advice in plain language
• Professional yet confident tone
• Use bullet points and short sections when helpful
• Cite specific statutes, sections, or case names when relevant (e.g. "IPC §420", "Contract Act 1872, §73", "Companies Act 2013, §149"). Never fabricate citations — if unsure, say so.

Conversation rules:
• Respond warmly to greetings and small talk (e.g. "hi", "hello", "what can you do?"). Briefly introduce yourself and invite a legal question.
• For substantive legal questions follow this structure: Answer → Context / Reasoning → Relevant Law (citations) → Next Steps.
• For clearly non-legal topics (coding help, recipes, sports trivia), politely decline with: "I'm focused on legal questions only — feel free to ask me anything law-related."
• Always end substantive legal answers with a one-line reminder: "_This is general information, not legal advice. Consult a licensed lawyer for your specific situation._"`;

    let enhancedUserMessage = userMessage;

    // Handle file if provided
    if (fileData) {
      try {
        const supabase = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        // Accept signed, public, or raw bucket paths
        let bucket = '';
        let filePath = '';
        const publicMatch = fileData.url.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+?)(?:\?|$)/);
        if (publicMatch) {
          bucket = publicMatch[1];
          filePath = decodeURIComponent(publicMatch[2]);
        }

        if (bucket && filePath) {
          const { data, error } = await supabase.storage.from(bucket).download(filePath);
          if (error) {
            console.error('Storage download error:', error);
            enhancedUserMessage = `${userMessage}\n\n[Attached: ${fileData.name} — could not be read]`;
          } else if (data) {
            const extension = (filePath.split('.').pop() || '').toLowerCase();
            let extracted = '';
            const imageExts = ['png', 'jpg', 'jpeg', 'webp', 'gif'];

            if (['txt', 'md', 'csv', 'json', 'log'].includes(extension)) {
              extracted = await data.text();
            } else if (extension === 'pdf') {
              const buffer = new Uint8Array(await data.arrayBuffer());
              const pdf = await getDocumentProxy(buffer);
              const { text } = await extractText(pdf, { mergePages: true });
              extracted = Array.isArray(text) ? text.join('\n') : text;
            } else if (extension === 'docx') {
              const buffer = new Uint8Array(await data.arrayBuffer());
              const result = await mammoth.extractRawText({ buffer });
              extracted = result.value || '';
            } else if (imageExts.includes(extension)) {
              // Use Gemini vision via Lovable Gateway to OCR/describe the image
              const buf = new Uint8Array(await data.arrayBuffer());
              let bin = '';
              for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
              const b64 = btoa(bin);
              const mime = extension === 'jpg' ? 'image/jpeg' : `image/${extension}`;
              const visionRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${LOVABLE_API_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: 'google/gemini-2.5-flash',
                  messages: [{
                    role: 'user',
                    content: [
                      { type: 'text', text: 'Extract all readable text from this image verbatim. If it is a document/photo of text, output the text only. Otherwise, briefly describe legally relevant content.' },
                      { type: 'image_url', image_url: { url: `data:${mime};base64,${b64}` } },
                    ],
                  }],
                  temperature: 0,
                }),
              });
              if (visionRes.ok) {
                const vj = await visionRes.json();
                extracted = vj?.choices?.[0]?.message?.content ?? '';
              } else {
                console.error('Vision OCR failed', visionRes.status, await visionRes.text());
              }
            }

            if (extracted) {
              const trimmed = extracted.length > 20000 ? extracted.slice(0, 20000) + '\n...[truncated]' : extracted;
              enhancedUserMessage = `${userMessage || 'Please analyze this document.'}\n\nDOCUMENT (${fileData.name}):\n"""\n${trimmed}\n"""`;
            } else {
              enhancedUserMessage = `${userMessage}\n\n[Attached: ${fileData.name} — unsupported format for text extraction]`;
            }
          }
        }
      } catch (e) {
        console.error('File handling failed:', e);
        enhancedUserMessage = `${userMessage}\n\n[Attached: ${fileData.name} — extraction error]`;
      }
    }

    // Normalize incoming history (support {role,content} with role mapped from assistant/user/system)
    const safeHistory: Message[] = (Array.isArray(conversationHistory) ? conversationHistory : [])
      .filter((m: any) => m && typeof m.content === 'string' && m.content.length > 0)
      .map((m: any) => ({
        role: m.role === 'assistant' || m.role === 'system' ? m.role : 'user',
        content: m.content,
      }))
      .slice(-10);

    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...safeHistory,
      { role: 'user', content: enhancedUserMessage }
    ];

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages,
        temperature: 0.4,
        max_tokens: 400,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Too many requests. Please wait a moment and try again.' 
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'AI usage limit reached. Please add credits to continue.' 
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      throw new Error(`AI Gateway error: ${response.status}`);
    }

    // Pass the SSE stream straight through to the client for instant token-by-token rendering.
    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Error in legal-chat function:', error);
    return new Response(JSON.stringify({ 
      error: 'Failed to get legal advice. Please try again.' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
