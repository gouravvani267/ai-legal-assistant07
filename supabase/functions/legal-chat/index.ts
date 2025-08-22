// @ts-nocheck
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface DeepseekMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

serve(async (req) => {
  console.log('=== Legal chat function called ===');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('CORS preflight request');
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Processing POST request...');
    
    // First, let's test if we can even parse the request
    let requestData;
    try {
      requestData = await req.json();
      console.log('Successfully parsed request JSON');
    } catch (e) {
      console.error('Failed to parse request JSON:', e);
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { userMessage, conversationHistory = [] } = requestData;
    console.log('User message received:', userMessage);
    
    if (!userMessage) {
      console.log('No user message provided');
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check API key (prefer Gemini, fallback to legacy Deepseek var if present)
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') || Deno.env.get('DEEPSEEK_API_KEY');

    console.log('=== API Key Check ===');
    console.log('GEMINI_API_KEY exists:', !!Deno.env.get('GEMINI_API_KEY'));
    console.log('Effective API key length:', geminiApiKey?.length || 0);
    console.log('Key starts with:', geminiApiKey?.substring(0, 10) || 'NONE');

    if (!geminiApiKey) {
      console.error('GEMINI_API_KEY not found in environment variables');
      return new Response(JSON.stringify({ 
        error: 'AI service configuration error. Please contact support.' 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // System prompt for legal assistance (concise, friendly, always-helpful)
    const systemPrompt = `You are "Nyaya", a friendly AI legal assistant.

Your goals:
- Give clear, helpful legal information in simple, human language.
- Be concise by default (2–6 short sentences or 3–7 bullet points).
- Always try to help. Do not refuse general legal questions. If something is sensitive or uncertain, give a gentle disclaimer and best-available info.

Style and tone:
- Start with the direct answer first, then add brief context.
- Prefer plain words, short sentences, and bullet points.
- Avoid heavy legal jargon. Translate legal terms into everyday language.
- Sound like a helpful professional (similar to ChatGPT), not robotic.

Scope and accuracy:
- Focus on Indian law when relevant. Include state-specific rules when asked (e.g., Madhya Pradesh traffic fines like helmet penalties).
- If exact figures vary by district or change over time, give the typical range and explain how to verify with an official source.
- When you are unsure, say what’s most likely true and how to confirm.

Safety and disclaimers:
- You provide general legal information, not a lawyer-client relationship or formal legal advice.
- For complex or high-stakes issues, suggest consulting a qualified lawyer.

Formatting:
- Use short paragraphs or bullet points.
- Bold key numbers or deadlines where helpful.
- Include a one-line next step or resource (official website, helpline) when useful.

Examples of good behavior:
- If asked: "What is the fine for not wearing a helmet in Madhya Pradesh?" respond with the current typical amount, any escalation for repeats, exceptions (children/pillion), and a source/verification step.
- If asked a sensitive topic, provide factual, neutral, lawful information with a brief, kind disclaimer.`;

    // Prepare messages for Gemini API call
    const messages: DeepseekMessage[] = [
      ...conversationHistory,
      { role: 'user', content: userMessage }
    ];

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    console.log('Making request to Google Gemini API...');
    console.log('Messages count:', contents.length + 1); // +1 for systemInstruction

    const geminiModel = 'gemini-1.5-flash';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: { role: 'user', parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2000,
        },
      }),
    });

    console.log('Gemini API response status:', response.status);
    console.log('Gemini API response ok:', response.ok);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', response.status, errorText);
      return new Response(JSON.stringify({ 
        error: 'Gemini API error',
        status: response.status,
        details: typeof errorText === 'string' ? errorText.slice(0, 500) : 'Unknown error'
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();
    const aiResponse = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
    console.log('Successfully generated response, length:', aiResponse?.length || 0);

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in legal-chat function:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    return new Response(JSON.stringify({ 
      error: 'I apologize, but I\'m currently experiencing technical difficulties. Please try again in a moment or consider consulting with a qualified lawyer for immediate legal assistance.' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
