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

interface OCRResult {
  extractedText: string;
  confidence: number;
  method: 'gemini-vision' | 'tesseract';
}

// Enhanced function to extract text from legal documents using OCR
async function extractTextFromLegalDocument(supabase: any, fileUrl: string, fileName: string): Promise<OCRResult> {
  try {
    console.log('Extracting text from legal document:', fileName);
    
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
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
      // For images, use Gemini Vision API for text extraction
      const arrayBuffer = await data.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      
      // Use Gemini specifically for OCR
      const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
      if (!geminiApiKey) {
        throw new Error('GEMINI_API_KEY not found');
      }

      const ocrRequestBody = {
        contents: [{
          role: 'user',
          parts: [
            { 
              text: `Extract all text from this legal document image. Return only the extracted text, maintaining the original formatting and structure. If the image contains legal document text, preserve all legal terminology, case numbers, dates, and formatting exactly as shown.` 
            },
            {
              inline_data: {
                mime_type: `image/${extension === 'jpg' ? 'jpeg' : extension}`,
                data: base64
              }
            }
          ],
        }],
        generationConfig: {
          temperature: 0.1, // Very low for accurate text extraction
          maxOutputTokens: 4000, // Higher limit for document text
        },
      };

      console.log('Using Gemini Vision for OCR...');
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(ocrRequestBody),
      });

      if (response.ok) {
        const data = await response.json();
        const extractedText = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
        
        if (extractedText.trim()) {
          console.log('Successfully extracted text using Gemini Vision, length:', extractedText.length);
          return {
            extractedText: extractedText.trim(),
            confidence: 0.9, // High confidence for Gemini Vision
            method: 'gemini-vision'
          };
        }
      }
      
      // Fallback: return image info if OCR fails
      return {
        extractedText: `[Legal Document Image: ${fileName}] - Image contains visual content that may include text. Please describe what you need help with regarding this document.`,
        confidence: 0.5,
        method: 'gemini-vision'
      };
      
    } else if (extension === 'pdf') {
      // For PDFs, convert to base64 and use Gemini
      const arrayBuffer = await data.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      
      return {
        extractedText: `[PDF Document: ${fileName}] - PDF analysis available via Gemini Vision. Content will be processed for legal analysis.`,
        confidence: 0.8,
        method: 'gemini-vision'
      };
      
    } else if (['txt', 'md'].includes(extension || '')) {
      // For text files, return text content directly
      const text = await data.text();
      return {
        extractedText: text,
        confidence: 1.0,
        method: 'gemini-vision'
      };
    } else {
      return {
        extractedText: `[File: ${fileName}] - File type not supported for text extraction. Supported formats: JPG, PNG, PDF, TXT.`,
        confidence: 0.1,
        method: 'gemini-vision'
      };
    }
  } catch (error) {
    console.error('Error extracting text from document:', error);
    return {
      extractedText: `[Error processing document: ${fileName}] - ${error.message}`,
      confidence: 0.0,
      method: 'gemini-vision'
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

    // Optimized system prompt for faster responses
    const systemPrompt = `You are "Nyaya", a confident AI legal assistant.

Role: Top-tier legal expertise across all jurisdictions (default: Indian law).

Style:
• Direct answers first
• Clear, practical advice
• Professional yet confident tone
• Use bullet points for structure

Scope: All legal matters - corporate, criminal, civil, constitutional, international.

Format: Answer → Context → Next Steps

Rules: Law-related queries only. For non-legal topics, respond: "Out of Scope: Law Only."`;

    // Prepare messages for Gemini API call
    let enhancedUserMessage = userMessage;
    
    // If there's a file, extract text first for better legal analysis
    if (fileData) {
      console.log('Processing legal document for text extraction:', fileData.name);
      const ocrResult = await extractTextFromLegalDocument(supabase, fileData.url, fileData.name);
      
      console.log(`Text extraction result: ${ocrResult.method}, confidence: ${ocrResult.confidence}`);
      console.log(`Extracted text length: ${ocrResult.extractedText.length}`);
      
      // Enhance user message with extracted text
      enhancedUserMessage = `${userMessage}

LEGAL DOCUMENT ANALYSIS:
Document: ${fileData.name}
Extraction Method: ${ocrResult.method}
Confidence: ${ocrResult.confidence}

EXTRACTED TEXT:
${ocrResult.extractedText}

Please analyze this legal document and provide relevant legal advice based on the extracted text and the user's question.`;
    }

    const messages: DeepseekMessage[] = [
      ...conversationHistory,
      { role: 'user', content: enhancedUserMessage }
    ];

    // Prepare content for Gemini API
    let requestBody: any = {
      systemInstruction: { role: 'user', parts: [{ text: systemPrompt }] },
      generationConfig: {
        temperature: 0.4, // Lower for faster, more focused responses
        maxOutputTokens: 1000, // Reduced for faster responses
      },
    };

    // Handle file uploads with enhanced OCR text extraction
    if (fileData) {
      const ocrResult = await extractTextFromLegalDocument(supabase, fileData.url, fileData.name);
      
      const extension = fileData.name.split('.').pop()?.toLowerCase();
      
      if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
        // For images, use both OCR text and vision analysis
        const arrayBuffer = await fetch(fileData.url).then(r => r.arrayBuffer());
        const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
        
        let mimeType = 'image/jpeg';
        if (extension === 'png') mimeType = 'image/png';
        
        requestBody.contents = [
          ...messages.slice(0, -1).map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          {
            role: 'user',
            parts: [
              { text: enhancedUserMessage },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64
                }
              }
            ],
          }
        ];
      } else {
        // For other file types, use text-only analysis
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

    const geminiModel = 'gemini-1.5-flash-latest'; // Latest stable flash model
    
    // Retry logic for 503 errors (overloaded)
    const maxRetries = 3;
    let lastError: any = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`Gemini API attempt ${attempt}/${maxRetries}`);
      
      // Add timeout to prevent CloudFlare timeouts
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // Reduced to 15 seconds
      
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