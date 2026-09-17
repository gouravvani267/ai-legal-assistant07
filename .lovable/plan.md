## Goal

Save the architecture writeup (already drafted and shown in chat) as a downloadable file so it can be reviewed offline before an interview. No app code changes.

## Deliverable

`AI Legal Assistant — Architecture & Interview Prep` written to Files as a markdown document containing:

- One-line pitch and system diagram (browser → cloud → AI gateway)
- Model table: `google/gemini-2.5-flash-lite` for chat, `google/gemini-2.5-flash` for image OCR, with settings and the reason each was chosen
- Request lifecycle for the `legal-chat` edge function (validate → download → extract → truncate 20k → build messages → stream)
- Retrieval section stating plainly that there is no vector DB, no embeddings and no chunking, what extractive context injection is, why it was the right v1 call, and where it breaks
- Memory/state table, latency engineering (SSE passthrough, typewriter buffer, backoff retry, 400-token cap), security and privacy notes
- A concrete upgrade path to real RAG: chunk 500–1500 chars with overlap, embed with `google/gemini-embedding-2`, store in pgvector, HNSW on a `halfvec(3072)` cast, cosine-distance `match_documents` function, hybrid with `tsvector`, and a small golden-set eval
- Likely interview questions with the answers to give, plus a "don't claim these" list

## After approval

The file appears in Files and can be downloaded or printed. Nothing in the running app changes.
