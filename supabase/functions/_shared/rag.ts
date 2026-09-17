import { extractText, getDocumentProxy } from "npm:unpdf@0.12.1";
import mammoth from "npm:mammoth@1.8.0";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const GATEWAY = "https://ai.gateway.lovable.dev/v1";
export const EMBEDDING_MODEL = "google/gemini-embedding-2";
export const EMBEDDING_DIMS = 3072;
export const CHAT_MODEL = "google/gemini-2.5-flash-lite";
export const VISION_MODEL = "google/gemini-2.5-flash";

const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif"];
const TEXT_EXTS = ["txt", "md", "csv", "json", "log", "html", "xml", "yml", "yaml"];

/** Extract plain text from an uploaded file blob. */
export async function extractDocumentText(
  blob: Blob,
  fileName: string,
  apiKey: string,
): Promise<string> {
  const extension = (fileName.split(".").pop() || "").toLowerCase();

  if (TEXT_EXTS.includes(extension)) {
    return await blob.text();
  }

  if (extension === "pdf") {
    const buffer = new Uint8Array(await blob.arrayBuffer());
    const pdf = await getDocumentProxy(buffer);
    const { text } = await extractText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join("\n") : text;
  }

  if (extension === "docx" || extension === "doc") {
    const buffer = new Uint8Array(await blob.arrayBuffer());
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
  }

  if (IMAGE_EXTS.includes(extension)) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    const b64 = btoa(bin);
    const mime = extension === "jpg" ? "image/jpeg" : `image/${extension}`;
    const res = await fetch(`${GATEWAY}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: VISION_MODEL,
        temperature: 0,
        messages: [{
          role: "user",
          content: [
            {
              type: "text",
              text:
                "Extract all readable text from this image verbatim. If it is a document or photo of text, output the text only. Otherwise briefly describe any legally relevant content.",
            },
            { type: "image_url", image_url: { url: `data:${mime};base64,${b64}` } },
          ],
        }],
      }),
    });
    if (!res.ok) {
      throw new Error(`Image OCR failed (${res.status})`);
    }
    const json = await res.json();
    return json?.choices?.[0]?.message?.content ?? "";
  }

  throw new Error(`Unsupported file type: .${extension}`);
}

export interface Chunk {
  index: number;
  content: string;
}

/**
 * Split text into overlapping chunks on paragraph/sentence boundaries.
 * ~1200 chars per chunk with ~180 chars overlap keeps retrieved context focused.
 */
export function chunkText(raw: string, size = 1200, overlap = 180): Chunk[] {
  const text = raw.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!text) return [];

  const paragraphs = text.split(/\n\n+/);
  const pieces: string[] = [];
  let current = "";

  const push = () => {
    const trimmed = current.trim();
    if (trimmed) pieces.push(trimmed);
    current = "";
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > size) {
      push();
      // split long paragraph on sentence boundaries
      const sentences = paragraph.match(/[^.!?\n]+[.!?]*\s*/g) || [paragraph];
      let buf = "";
      for (const sentence of sentences) {
        if ((buf + sentence).length > size && buf) {
          pieces.push(buf.trim());
          buf = buf.slice(Math.max(0, buf.length - overlap));
        }
        buf += sentence;
      }
      if (buf.trim()) pieces.push(buf.trim());
      continue;
    }

    if ((current + "\n\n" + paragraph).length > size && current) {
      push();
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  push();

  // add overlap between adjacent pieces for context continuity
  return pieces
    .map((piece, i) => {
      if (i === 0) return piece;
      const prev = pieces[i - 1];
      const tail = prev.slice(Math.max(0, prev.length - overlap));
      return `${tail}\n${piece}`;
    })
    .filter((p) => p.trim().length > 30)
    .map((content, index) => ({ index, content }));
}

/** Embed texts through the Lovable AI Gateway (batches of 100, per-model cap). */
export async function embedTexts(texts: string[], apiKey: string): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 100) {
    const batch = texts.slice(i, i + 100);
    const res = await fetch(`${GATEWAY}/embeddings`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: EMBEDDING_MODEL, input: batch }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Embedding failed (${res.status}): ${body.slice(0, 300)}`);
    }
    const json = await res.json();
    const sorted = [...(json.data ?? [])].sort((a: any, b: any) => a.index - b.index);
    for (const item of sorted) out.push(item.embedding as number[]);
  }
  return out;
}

/** Parse a storage bucket + path out of a public/signed Supabase storage URL. */
export function parseStorageUrl(url: string): { bucket: string; path: string } | null {
  const match = url.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+?)(?:\?|$)/);
  if (!match) return null;
  return { bucket: match[1], path: decodeURIComponent(match[2]) };
}
