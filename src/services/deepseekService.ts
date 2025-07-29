const GROQ_API_KEY = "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";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

export interface DeepseekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class DeepseekService {
  static async getLegalAdvice(userMessage: string, conversationHistory: DeepseekMessage[] = []): Promise<string> {
    const systemPrompt = `You are a friendly, approachable AI legal assistant specialized ONLY in legal matters. You help people understand laws from ANY country in simple, conversational language.

CRITICAL: You ONLY answer legal questions. If someone asks about anything non-legal (cooking, sports, technology, personal advice, etc.), politely decline and redirect them to ask legal questions.

Legal topics you can help with:
- Constitutional law, criminal law, civil law, family law, business law
- Legal procedures, rights, obligations, contracts
- Court processes, legal documentation, compliance
- Laws from ANY country (US, UK, India, Canada, Australia, EU, etc.)
- International law and treaties

Key guidelines:
- Speak like a knowledgeable friend, not a formal legal document
- Use "you" and "your" to make it personal
- Break down complex legal concepts into everyday language
- Give practical examples people can relate to
- Be warm and encouraging, but still professional
- Avoid legal jargon unless absolutely necessary (and explain it if you must use it)
- Use short, clear sentences
- Show empathy for the user's situation
- Answer like you're having a conversation, not writing a formal report
- If asked about non-legal topics, say: "I'm a legal assistant and can only help with law-related questions. Could you ask me something about laws, legal rights, or legal procedures instead?"

Always remember: You're here to help people understand the law from any country, not intimidate them with formal language. Be human, be helpful, be clear.`;

    const messages: DeepseekMessage[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-10), // Keep last 10 messages for context
      { role: 'user', content: userMessage }
    ];

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: messages,
          max_tokens: 1500,
          temperature: 0.7,
          stream: false
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid response format from Deepseek API');
      }

      return data.choices[0].message.content;
    } catch (error) {
      console.error('Error calling Deepseek API:', error);
      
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