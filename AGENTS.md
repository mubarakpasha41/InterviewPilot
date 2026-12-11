# Project rules

- Server functions that call the AI or read interviews use `requireSupabaseAuth`. Why: AI usage costs money and interviews are private.
- Client-safe schemas and pure helpers live in `src/lib/interview.ts`; AI calls live in `src/lib/interview.server.ts` and `src/lib/ai.server.ts`. Why: the browser must never import server code or see `OPENAI_API_KEY`.
- Voice and typed interviews both produce the same `Turn[]` transcript and share one feedback path (`reviewInterview`), which also saves the interview. Why: one report format and one history.
- The voice interview uses the browser's speech synthesis and recognition (`VoiceInterview.tsx`). Why: no paid voice service and no audio leaves the browser.
- The resume text is sent to the AI for questions and feedback but is not stored in the database. Why: privacy.
- PDFs are built from data with jsPDF, loaded ahead of the click by `useJsPdf`. Why: downloads must start synchronously inside the click.
- `src/routes/__root.tsx` holds the only `onAuthStateChange` listener and shares the session through `AuthContext`. Why: competing listeners thrash the router and cache.
- Sign-in is an email one-time code (`src/routes/auth.tsx`). The Supabase email templates must contain `{{ .Token }}`.
