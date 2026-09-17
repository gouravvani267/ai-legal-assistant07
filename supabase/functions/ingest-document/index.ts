import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  chunkText,
  corsHeaders,
  embedTexts,
  extractDocumentText,
  parseStorageUrl,
} from "../_shared/rag.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "AI is not configured." }, 500);

    const body = await req.json();
    const {
      name,
      url,
      storagePath,
      bucket: bucketInput,
      sessionId,
      mimeType,
      sizeBytes,
    } = body ?? {};

    if (!name || (!url && !storagePath)) {
      return json({ error: "name and url (or storagePath) are required" }, 400);
    }
    if (!sessionId || typeof sessionId !== "string") {
      return json({ error: "sessionId is required" }, 400);
    }

    let bucket = bucketInput || "uploadfiles";
    let path = storagePath as string | undefined;
    if (!path && url) {
      const parsed = parseStorageUrl(url);
      if (!parsed) return json({ error: "Could not resolve the uploaded file location" }, 400);
      bucket = parsed.bucket;
      path = parsed.path;
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Resolve the signed-in user, when a real user token was sent.
    let ownerId: string | null = null;
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (token) {
      const { data } = await admin.auth.getUser(token);
      ownerId = data?.user?.id ?? null;
    }

    const { data: doc, error: insertError } = await admin
      .from("documents")
      .insert({
        owner_id: ownerId,
        session_id: sessionId,
        name,
        storage_bucket: bucket,
        storage_path: path,
        mime_type: mimeType ?? null,
        size_bytes: sizeBytes ?? null,
        status: "processing",
      })
      .select("id")
      .single();

    if (insertError || !doc) {
      console.error("documents insert failed", insertError);
      return json({ error: "Could not register the document" }, 500);
    }

    const fail = async (message: string) => {
      await admin.from("documents")
        .update({ status: "failed", error_message: message })
        .eq("id", doc.id);
      return json({ error: message, documentId: doc.id }, 422);
    };

    const { data: file, error: downloadError } = await admin.storage.from(bucket).download(path!);
    if (downloadError || !file) {
      console.error("storage download failed", downloadError);
      return await fail("The uploaded file could not be read.");
    }

    let text = "";
    try {
      text = await extractDocumentText(file, name, LOVABLE_API_KEY);
    } catch (e) {
      console.error("extraction failed", e);
      return await fail(e instanceof Error ? e.message : "Text extraction failed.");
    }

    const chunks = chunkText(text);
    if (chunks.length === 0) {
      return await fail("No readable text was found in this file.");
    }

    let embeddings: number[][];
    try {
      embeddings = await embedTexts(chunks.map((c) => c.content), LOVABLE_API_KEY);
    } catch (e) {
      console.error("embedding failed", e);
      return await fail("Could not index the document. Please try again.");
    }

    const rows = chunks.map((c, i) => ({
      document_id: doc.id,
      owner_id: ownerId,
      session_id: sessionId,
      is_shared: false,
      chunk_index: c.index,
      content: c.content,
      token_estimate: Math.ceil(c.content.length / 4),
      embedding: JSON.stringify(embeddings[i]),
    }));

    for (let i = 0; i < rows.length; i += 50) {
      const { error: chunkError } = await admin.from("document_chunks").insert(rows.slice(i, i + 50));
      if (chunkError) {
        console.error("chunk insert failed", chunkError);
        return await fail("Could not save the document index.");
      }
    }

    await admin.from("documents").update({
      status: "ready",
      char_count: text.length,
      chunk_count: rows.length,
      error_message: null,
    }).eq("id", doc.id);

    return json({ documentId: doc.id, chunks: rows.length, characters: text.length });
  } catch (error) {
    console.error("ingest-document error", error);
    return json({ error: "Document ingestion failed. Please try again." }, 500);
  }
});
