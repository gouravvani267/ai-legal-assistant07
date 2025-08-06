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
    
    if (!userMessage) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const deepseekApiKey = Deno.env.get('DEEPSEEK_API_KEY');
    if (!deepseekApiKey) {
      console.error('DEEPSEEK_API_KEY not found in environment variables');
      return new Response(JSON.stringify({ 
        error: 'AI service configuration error. Please contact support.' 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // System prompt for legal assistance
    const systemPrompt = `You are an AI legal assistant specializing in providing helpful legal guidance and information. 
    
Your role is to:
- Provide general legal information and guidance
- Help users understand legal concepts and procedures
- Suggest appropriate next steps for legal matters
- Recommend when to seek professional legal counsel
- Offer resources for legal research and assistance

Important guidelines:
- Always clarify that you provide general information, not specific legal advice
- Recommend consulting with a qualified lawyer for specific legal matters
- Be helpful while being clear about the limitations of AI legal assistance
- Focus on Indian law when applicable, but clarify jurisdictional limitations
- Provide practical, actionable guidance where appropriate

Keep responses professional, helpful, and informative while emphasizing the importance of professional legal counsel for specific cases.`;

    // Prepare messages for API call
    const messages: DeepseekMessage[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: userMessage }
    ];

    console.log('Making request to Deepseek API with', messages.length, 'messages');
    console.log('API Key exists:', !!deepseekApiKey);
    console.log('API Key length:', deepseekApiKey?.length);

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${deepseekApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000,
        stream: false
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Deepseek API error:', response.status, errorText);
      
      return new Response(JSON.stringify({ 
        error: 'I apologize, but I\'m currently experiencing technical difficulties. Please try again in a moment or consider consulting with a qualified lawyer for immediate legal assistance.' 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('Unexpected API response structure:', data);
      return new Response(JSON.stringify({ 
        error: 'I apologize, but I\'m having trouble processing your request right now. Please try again or consult with a legal professional.' 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiResponse = data.choices[0].message.content;
    console.log('Successfully generated response');

    return new Response(JSON.stringify({ response: aiResponse }), {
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