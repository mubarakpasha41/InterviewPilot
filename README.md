# InterviewPilot

Practise mock interviews for a specific job. Paste a job description, optionally add your resume, say whether
you are a **fresher** or **experienced**, and get tailored questions, a voice or typed interview, and written
feedback you can download as a PDF. Sign in with a **one-time email code (OTP)**.

This app is self-contained: no hosted-builder account is needed. You bring a Supabase project (database and
sign-in) and an API key for any OpenAI-compatible AI service.

## What it uses

- TanStack Start (React 19, TypeScript, Vite), Tailwind CSS 4
- Supabase (Postgres, Auth with email OTP, row-level security)
- Any OpenAI-compatible chat API for questions and feedback (default: OpenAI `gpt-4o-mini`)
- Voice interview: the browser's own speech synthesis and speech recognition (Chrome, Edge, Safari)
- Resume upload: PDF and text files are read in the browser with `pdfjs-dist`

## Set up

1. **Supabase**
   - Create a project at https://supabase.com.
   - SQL editor: run `supabase/schema.sql` (the `interviews` table and its security rules).
   - Authentication > Providers: keep **Email** enabled.
   - Authentication > Email Templates: edit **Magic Link** and **Confirm signup** so the message contains the
     code, for example `Your sign-in code is {{ .Token }}`. Without `{{ .Token }}` the email only holds a link.
   - Authentication > URL Configuration: set Site URL to where the app runs (`http://localhost:3000` locally).
   - Supabase's built-in email sender is limited to a few messages per hour. For real use, add your own SMTP
     (Authentication > SMTP Settings, for example Resend, Brevo or Gmail).
   - Optional Google sign-in: enable the Google provider, then set `VITE_ENABLE_GOOGLE=true` in `.env`.
2. **AI key**: create an API key with your AI provider (https://platform.openai.com/api-keys).
3. **Environment**: `cp .env.example .env` and fill in the Supabase URL and publishable (anon) key, and
   `OPENAI_API_KEY`. To use another provider, set `AI_BASE_URL` and `AI_MODEL` (the model must support
   JSON-schema structured output).
4. **Run**:

   ```sh
   npm install
   npm run dev        # http://localhost:3000
   ```

## Build and deploy

```sh
npm run build
npm start            # node --env-file=.env .output/server/index.mjs
```

The build produces a Node server in `.output/`. Run it anywhere that runs Node 20+ (a VPS, Render, Railway,
Fly.io, a Docker container) and set the same environment variables there. Never put `OPENAI_API_KEY` in
browser code or a `VITE_` variable.

## Tests

```sh
npm test
```

## Project layout

- `src/routes/` pages (`auth` sign-in, `_authenticated/interview` the interview flow, `dashboard`, history)
- `src/components/interview/` setup form, ready screen, voice and typed interviews, report
- `src/lib/interview.ts` shared schemas and helpers; `interview.server.ts` AI prompts; `ai.server.ts` AI client
- `src/integrations/supabase/` Supabase clients and the auth middleware for server functions
