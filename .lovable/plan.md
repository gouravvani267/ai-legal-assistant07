## Goal
Let visitors use the chatbot without signing in. Auth becomes optional (still available for those who want it).

## Changes

**`src/components/PremiumChatInterface.tsx`**
- Remove the `if (!user) { setShowAuthDialog(true); return; }` block in `handleSubmit` so unsigned users can send messages.
- File attachments require Supabase storage auth — if no `user`, gate just the file-upload path: show a toast/auth prompt only when an unsigned user tries to attach a file, while plain text chat works freely.
- Keep the existing header "Sign in" button so users can still log in optionally.

**No backend changes**
- `legal-chat` edge function already runs without JWT verification, so anonymous calls already work.
- Chats live in component state, which is fine for anonymous sessions (no persistence across reloads — matches current behavior for signed-in users too).

## Out of scope
- Persisting anonymous chat history to the database.
- Anonymous file uploads (would require a public storage bucket + rate limiting).