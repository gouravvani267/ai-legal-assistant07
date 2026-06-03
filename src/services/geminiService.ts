import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export interface GeminiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class GeminiService {
  static async streamLegalAdvice(
    userMessage: string,
    conversationHistory: GeminiMessage[] = [],
    fileData: { name: string; url: string; size: number } | undefined,
    jurisdiction: string | undefined,
    onToken: (chunk: string) => void
  ): Promise<string> {
    const url = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/legal-chat`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_PUBLISHABLE_KEY,
        'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({
        userMessage,
        conversationHistory: conversationHistory.slice(-10),
        fileData,
        jurisdiction,
      }),
    });

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => '');
      let msg = `Request failed (${res.status})`;
      try { const j = JSON.parse(text); if (j?.error) msg = j.error; } catch {}
      throw new Error(msg);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let full = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const rawLine = buffer.slice(0, nl).replace(/\r$/, '');
        buffer = buffer.slice(nl + 1);
        if (!rawLine.startsWith('data:')) continue;
        const payload = rawLine.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const evt = JSON.parse(payload);
          const delta = evt?.choices?.[0]?.delta?.content
            ?? evt?.choices?.[0]?.message?.content
            ?? '';
          if (delta) {
            full += delta;
            onToken(delta);
          }
        } catch {
          // ignore non-JSON keep-alives
        }
      }
    }

    return full;
  }

  static async getLegalAdvice(
    userMessage: string, 
    conversationHistory: GeminiMessage[] = [],
    fileData?: { name: string; url: string; size: number },
    jurisdiction?: string
  ): Promise<string> {
    try {
      console.log('Invoking Supabase edge function legal-chat with message:', userMessage);

      const { data, error } = await supabase.functions.invoke('legal-chat', {
        body: {
          userMessage,
          conversationHistory: conversationHistory.slice(-10),
          fileData,
          jurisdiction,
        }
      });

      if (error) {
        console.error('Edge function error (invoke):', error);

        // Fallback: direct fetch to show real status codes
        const url = `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/legal-chat`;
        const fallbackResponse = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            userMessage,
            conversationHistory: conversationHistory.slice(-10),
            fileData,
            jurisdiction,
          }),
        });

        const text = await fallbackResponse.text();
        throw new Error(`Edge Function returned a non-2xx status code (status: ${fallbackResponse.status}). Body: ${text.slice(0, 500)}`);
      }

      if (!data || !(data as any).response) {
        throw new Error('Invalid response from AI service');
      }

      return (data as any).response as string;

    } catch (error: any) {
      console.error('Error calling AI legal service:', error);

      // More descriptive fallback
      return `Error: ${error?.message || error?.toString() || 'Unknown error. The Gemini API key may not be working.'}`;
    }
  }
}
