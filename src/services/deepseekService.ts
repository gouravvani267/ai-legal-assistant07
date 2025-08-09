import { supabase } from "@/integrations/supabase/client";

export interface DeepseekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class DeepseekService {
  static async getLegalAdvice(userMessage: string, conversationHistory: DeepseekMessage[] = []): Promise<string> {
    try {
      console.log('Calling legal-chat function with message:', userMessage);
      // Call the secure Supabase edge function
      const { data, error } = await supabase.functions.invoke('legal-chat', {
        body: {
          userMessage,
          conversationHistory: conversationHistory.slice(-10) // Keep last 10 messages for context
        }
      });

      console.log('Function response:', { data, error });

      if (error) {
        console.error('Error calling legal-chat function:', error);
        throw new Error(error.message || 'Failed to get AI response');
      }

      if (!data || !data.response) {
        throw new Error('Invalid response from AI service');
      }

      return data.response;

    } catch (error) {
      console.error('Error calling AI legal service:', error);
      
      // Fallback response
      return `api is not working properly.if ur a dev of this,please check index.ts file and tr again`;
    }
  }
}