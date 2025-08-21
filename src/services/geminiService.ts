import { supabase } from "@/integrations/supabase/client";

export interface GeminiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class GeminiService {
  static async getLegalAdvice(userMessage: string, conversationHistory: GeminiMessage[] = []): Promise<string> {
    try {
      console.log('Calling local legal-chat function with message:', userMessage);
      
      // Call the local Deno function directly
      const response = await fetch('http://127.0.0.1:8000/legal-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userMessage,
          conversationHistory: conversationHistory.slice(-10) // Keep last 10 messages for context
        })
      });

      console.log('Function response status:', response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('Function response data:', data);

      if (!data || !data.response) {
        throw new Error('Invalid response from AI service');
      }

      return data.response;

    } catch (error: any) {
      console.error('Error calling AI legal service:', error);

      // More descriptive fallback
      return `Error: ${error?.message || error?.toString() || 'Unknown error. The Gemini API key may not be working.'}`;
    }
  }
}
