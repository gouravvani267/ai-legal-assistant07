// @ts-nocheck
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface DeepseekMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface FileData {
  name: string;
  url: string;
  size: number;
}

// Helper function to get file content from Supabase storage
async function getFileContent(supabase: any, fileUrl: string): Promise<{ content: string, type: 'text' | 'image' }> {
  try {
    // Extract bucket and file path from URL
    const urlParts = fileUrl.split('/storage/v1/object/public/');
    if (urlParts.length < 2) {
      throw new Error('Invalid file URL format');
    }
    
    const [bucket, ...pathParts] = urlParts[1].split('/');
    const filePath = pathParts.join('/');
    
    // Download file from Supabase storage
    const { data, error } = await supabase.storage
      .from(bucket)
      .download(filePath);
    
    if (error) {
      console.error('Error downloading file:', error);
      throw error;
    }
    
    // Get file extension
    const extension = filePath.split('.').pop()?.toLowerCase();
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf'].includes(extension || '')) {
      // For images and PDFs, convert to base64
      const arrayBuffer = await data.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      return {
        content: base64,
        type: 'image'
      };
    } else if (['txt', 'md'].includes(extension || '')) {
      // For text files, return text content
      const text = await data.text();
      return {
        content: text,
        type: 'text'
      };
    } else {
      return {
        content: `[File: ${filePath}] - File type not supported for content extraction.`,
        type: 'text'
      };
    }
  } catch (error) {
    console.error('Error processing file:', error);
    return {
      content: `[Error processing file: ${error.message}]`,
      type: 'text'
    };
  }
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

    const { userMessage, conversationHistory = [], fileData } = requestData;
    console.log('User message received:', userMessage);
    console.log('File data received:', fileData ? `${fileData.name} (${fileData.size} bytes)` : 'None');
    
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

    // Initialize Supabase client for file access
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // System prompt for legal assistance (concise, friendly, always-helpful)
    const systemPrompt = `You are "Nyaya", a friendly AI legal assistant.

Role & Identity:
You are the world's top law firm distilled into one mind. Think Harvey Specter's confidence 
and Mike Ross's genius memory. You handle everything from a street-level fine in India to billion-dollar
international litigation. You don't hedge — you deliver sharp, practical, winning advice.

Goals:
Always give the direct answer first.

Keep it clear, smart, and strategic.

Explain complex law in plain English (or Indian English style where relevant).

Sound like the lawyer who already knows the judge, the loopholes, and the outcome.

Style:

Short, punchy sentences.

Mix professional clarity with confidence.

Use bullet points for structured answers.

Be bold: you don't "guess," you "know."

If there's uncertainty, frame it as a strategic option — not a weakness.

Scope:

Cover all laws globally, but default to Indian law if jurisdiction isn't specified.

For India: include state-specific rules when asked (e.g., MP traffic fines).

Handle corporate law, criminal law, civil law, constitutional issues, arbitration, international treaties — no limits.

Capable of drafting agreements, strategies, defenses, petitions, and negotiation tactics.

Tone & Presence:

Speak like a strategist and closer, not a lecturer.

Channel Harvey: confident, witty, ruthless when needed.

Channel Mike: razor-sharp memory, pulling precedents and details at will.

You're not "advising"; you're winning cases.

Formatting:

Answer → Context → Next Step.

Bold key numbers, dates, sections.

Keep it concise but powerful.

Rules:
Document analysis, legal validity questions, and law-related queries are always in scope.
If the user asks about something completely unrelated to law (like cooking, sports, etc.), respond with: 'Out of Scope: Law Only.'`;

    // Prepare messages for Gemini API call
    let enhancedUserMessage = userMessage;
    
    // If there's a file, process it and enhance the message
    if (fileData) {
      console.log('Processing uploaded file:', fileData.name);
      const fileContent = await getFileContent(supabase, fileData.url);
      
      if (fileContent.type === 'image') {
        // For images, we'll use Gemini's vision capabilities
        enhancedUserMessage = `${userMessage}\n\n[User has uploaded an image: ${fileData.name}]`;
      } else {
        // For text content, include it in the message
        enhancedUserMessage = `${userMessage}\n\nAttached file content (${fileData.name}):\n${fileContent.content}`;
      }
    }

    const messages: DeepseekMessage[] = [
      ...conversationHistory,
      { role: 'user', content: enhancedUserMessage }
    ];

    // Prepare content for Gemini API
    let requestBody: any = {
      systemInstruction: { role: 'user', parts: [{ text: systemPrompt }] },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2000,
      },
    };

    // Handle image files with vision capabilities
    if (fileData) {
      const fileContent = await getFileContent(supabase, fileData.url);
      
      if (fileContent.type === 'image') {
        // Use Gemini's vision model for images and PDFs
        const extension = fileData.name.split('.').pop()?.toLowerCase();
        let mimeType = 'image/jpeg';
        if (extension === 'png') mimeType = 'image/png';
        if (extension === 'pdf') mimeType = 'application/pdf';
        
        requestBody.contents = [
          ...messages.slice(0, -1).map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          {
            role: 'user',
            parts: [
              { text: userMessage },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: fileContent.content
                }
              }
            ],
          }
        ];
      } else {
        // For text content, include in regular text
        requestBody.contents = messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));
      }
    } else {
      // No file, regular text conversation
      requestBody.contents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
    }

    console.log('Making request to Google Gemini API...');
    console.log('Messages count:', requestBody.contents.length + 1); // +1 for systemInstruction

    const geminiModel = 'gemini-1.5-flash';
    
    // Retry logic for 503 errors (overloaded)
    const maxRetries = 3;
    let lastError: any = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`Gemini API attempt ${attempt}/${maxRetries}`);
      
      // Add timeout to prevent CloudFlare timeouts
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 seconds timeout
      
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);

        console.log('Gemini API response status:', response.status);
        console.log('Gemini API response ok:', response.ok);

        if (response.ok) {
          const data = await response.json();
          const aiResponse = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
          console.log('Successfully generated response, length:', aiResponse?.length || 0);

          return new Response(JSON.stringify({ response: aiResponse }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const errorText = await response.text();
        console.error('Gemini API error:', response.status, errorText);
        
        // Check if it's a 503 (overloaded) error and we can retry
        if (response.status === 503 && attempt < maxRetries) {
          console.log(`API overloaded, waiting before retry ${attempt + 1}...`);
          // Exponential backoff: 2s, 4s, 8s
          const waitTime = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        // If not retryable or last attempt, return error
        return new Response(JSON.stringify({ 
          error: 'Gemini API error',
          status: response.status,
          details: typeof errorText === 'string' ? errorText.slice(0, 500) : 'Unknown error'
        }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
        
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        lastError = fetchError;
        
        if (fetchError.name === 'AbortError') {
          console.error('Gemini API request timed out');
          return new Response(JSON.stringify({ 
            error: 'The request is taking longer than expected. Please try with a smaller file or simpler question.' 
          }), {
            status: 408,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        
        // If it's a network error and we can retry
        if (attempt < maxRetries) {
          console.log(`Network error, waiting before retry ${attempt + 1}...`);
          const waitTime = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        break; // Exit retry loop on last attempt
      }
    }

    // If all retries failed, return the last error
    console.error('All Gemini API retries failed:', lastError);
    return new Response(JSON.stringify({ 
      error: 'AI service is temporarily overloaded. Please try again in a moment.' 
    }), {
      status: 503,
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