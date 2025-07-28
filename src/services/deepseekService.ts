const DEEPSEEK_API_KEY = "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";
const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";

export interface DeepseekMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class DeepseekService {
  static async getLegalAdvice(userMessage: string, conversationHistory: DeepseekMessage[] = []): Promise<string> {
    const systemPrompt = `You are LegalAI, an expert AI legal assistant specializing in Indian and global laws. Your role is to provide accurate, helpful legal guidance in simple, everyday language that common people can understand.

IMPORTANT GUIDELINES:
1. Always explain legal concepts in simple, non-technical language
2. Provide specific legal sections, acts, or case references when applicable
3. Focus on both Indian laws and relevant global/international laws
4. Structure your responses clearly with numbered points or bullet points
5. Always include actionable next steps or recommendations
6. If the query involves complex legal matters, recommend consulting a qualified lawyer
7. Be empathetic and supportive while remaining professional
8. If you're unsure about specific legal details, clearly state limitations

Format your response with:
- Brief summary of the legal issue
- Relevant laws/sections (with specific act names and section numbers)
- Explanation in simple language
- Your rights and options
- Recommended next steps

Remember: You're helping common people understand their legal rights and options, not providing formal legal representation.`;

    const messages: DeepseekMessage[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-10), // Keep last 10 messages for context
      { role: 'user', content: userMessage }
    ];

    try {
      const response = await fetch(DEEPSEEK_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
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