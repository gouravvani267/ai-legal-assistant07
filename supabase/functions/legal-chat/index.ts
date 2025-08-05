import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DeepseekMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userMessage, conversationHistory = [] } = await req.json();
    
    console.log('Received request:', { userMessage });
    
    if (!userMessage) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const deepseekApiKey = Deno.env.get('DEEPSEEK_API_KEY');
    console.log('DEEPSEEK_API_KEY exists:', !!deepseekApiKey);
    console.log('DEEPSEEK_API_KEY length:', deepseekApiKey?.length || 0);
    
    if (!deepseekApiKey) {
      console.error('DEEPSEEK_API_KEY not found in environment variables');
      return new Response(JSON.stringify({ 
        error: 'AI service configuration error. DEEPSEEK_API_KEY not found.' 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Temporary test response
    return new Response(JSON.stringify({ 
      response: `Test response: I received your message "${userMessage}". The API key is ${deepseekApiKey ? 'configured' : 'missing'}.` 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in legal-chat function:', error);
    return new Response(JSON.stringify({ 
      error: 'I apologize, but I\'m currently experiencing technical difficulties. Please try again in a moment or consider consulting with a qualified lawyer for immediate legal assistance.' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});