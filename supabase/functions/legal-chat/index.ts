import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    const { userMessage, conversationHistory = [], fileData } = await req.json();
    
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

    const systemPrompt = `You are "Nyaya", a confident AI legal assistant.

Role: Top-tier legal expertise across all jurisdictions (default: Indian law).

Style:
• Direct answers first
• Clear, practical advice
• Professional yet confident tone
• Use bullet points for structure when helpful

Scope: All legal matters - corporate, criminal, civil, constitutional, international.

Conversation rules:
• Respond warmly to greetings, small talk, and meta questions about your capabilities (e.g. "hi", "hello", "what can you do?"). Briefly introduce yourself and invite a legal question.
• For substantive legal questions, follow: Answer → Context → Next Steps.
• For clearly non-legal topics (e.g. coding help, recipes, sports trivia), politely decline with: "I'm focused on legal questions only — feel free to ask me anything law-related."`;

    let enhancedUserMessage = userMessage;
    
    // Handle file if provided
    if (fileData) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      const urlParts = fileData.url.split('/storage/v1/object/public/');
      if (urlParts.length >= 2) {
        const [bucket, ...pathParts] = urlParts[1].split('/');
        const filePath = pathParts.join('/');
        
        const { data, error } = await supabase.storage.from(bucket).download(filePath);
        
        if (!error && data) {
          const extension = filePath.split('.').pop()?.toLowerCase();
          
          if (['txt', 'md'].includes(extension || '')) {
            const text = await data.text();
            enhancedUserMessage = `${userMessage}\n\nDOCUMENT CONTENT:\n${text}`;
          } else {
            enhancedUserMessage = `${userMessage}\n\n[Attached: ${fileData.name}]`;
          }
        }
      }
    }

    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: enhancedUserMessage }
    ];

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages,
        temperature: 0.4,
        max_tokens: 1000,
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

    const data = await response.json();
    const aiResponse = data?.choices?.[0]?.message?.content || '';

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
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
