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
      return `I apologize, but I'm currently experiencing technical difficulties connecting to my AI legal database. 

However, I can provide some general guidance: Your question appears to involve legal matters that may require specific analysis of applicable laws and regulations.

**General Recommendations:**
1. **Document everything** related to your legal concern
2. **Consult a qualified lawyer** for personalized legal advice
3. **Research relevant laws** on official government legal portals
4. **Consider legal aid** if you need affordable legal assistance

**For Indian Legal Matters:**
- Visit the official Government of India legal portal
- Contact your local legal aid clinic
- Consult the Bar Council of India for lawyer referrals

Please try your question again in a moment, or consider rephrasing it for better assistance.`;
    }
  }
}