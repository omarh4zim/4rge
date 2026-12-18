# 09 — Deployment (v3, $0 hosting)

| Piece                 | Local                                            | Production                                              | Cost              |
| --------------------- | ------------------------------------------------ | ------------------------------------------------------- | ----------------- |
| Web app               | `pnpm dev`                                       | Vercel Hobby                                            | $0                |
| Database/Auth/Storage | `supabase start`                                 | Supabase Free (pauses after 7 days idle)                | $0                |
| Compiler              | Google's public DartPad backend                  | same (`stable.api.dartpad.dev`)                         | $0                |
| Run frame             | `pnpm frame:build && pnpm frame:dev` (port 5200) | its own Vercel project on a separate registrable domain | $0                |
| AI                    | `AI_FAKE=1` or a Gemini key                      | Gemini API, free tier                                   | $0 (daily limits) |

## Env vars (never commit; `.env.example` lists them)

Web: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `GEMINI_API_KEY` (server only), `GEMINI_MODEL` (tutor and other student features, default `gemini-3.5-flash-lite`), `GEMINI_FALLBACK_MODEL` (default `gemini-3.1-flash-lite`; empty turns it off), `GEMINI_IMPORT_MODEL` (lecture import, default `gemini-3.8-flash`), `NEXT_PUBLIC_RUN_FRAME_ORIGIN`, `NEXT_PUBLIC_COMPILE_ARTIFACTS_URL` (default the backend's `/artifacts`), optional `COMPILE_SERVICE_URL`/`COMPILE_SERVICE_TOKEN` (only for a self-hosted dart_services), `NEXT_PUBLIC_CONTACT_EMAIL`.
Private demo (optional, server only): `DEMO_TOKEN` (16+ characters; the demo lives at `/demo/<DEMO_TOKEN>` and does not exist without it), `DEMO_GUEST_NAME` (the greeting), `DEMO_STUDENT_EMAIL` and `DEMO_TEACHER_EMAIL` (prepared accounts the demo signs into with one click; no passwords are stored: the server opens the session with the service role; visitors get guided tips and a switch between the two).
Run frame project (build time): `RUN_FRAME_PARENT_ORIGINS` (comma list of app origins), optional `NEXT_PUBLIC_COMPILE_ARTIFACTS_URL`.
Tests: `AI_FAKE=1` (set by `playwright.config.ts`), `DARTPAD_LIVE=1` for the live compiler unit test.

## Supabase Auth dashboard settings (hosted projects)

- Email: confirm email on, secure email change on, secure password change on, OTP expiration 600 s, OTP length 8 (must match `lib/auth/codes.ts`), minimum password length 10, leaked-password protection if available.
- Providers: Google on; manual linking on.
- Templates: `supabase/templates/*.html`. SMTP: custom (ADR-004).
- Rate limits: sign-in/sign-up 150 / 5 min (a class signs up from one network), token verifications stay at 30 / 5 min.
- URL configuration: site URL and `<origin>/auth/callback` for each environment.

## Deploying the database

`supabase db push --linked --dry-run` first, then a real push after review. Migrations since v2: `20261008225311_v3_tutor`, `20261009000358_v3_class_cards`, `20261009004446_v3_select_own_new_rows`, `20261009181208_v3_concept_topics_done` (applied to dev 2026-10-09). The v3 migration **drops** the v2 tables (quests, items, XP, snippets, live class, notifications); back up the dev data first if it matters. **Done for the dev project on 2026-10-09** (backup of its data and schema in the git-ignored `.backups/`; all five pending migrations applied, verified: v3 tables with RLS, no policies on `exercise_secrets`, users kept).

## 👤 One-time setup only a human can do

1. A Gemini API key → `GEMINI_API_KEY` in Vercel, and a different one in `.env.local`, so local testing doesn't use up the students' daily free allowance. To change keys, edit the variable by hand; the app never rotates between keys or accounts to get around Google's limits.
2. Two Vercel projects: the web app, and the run frame (`run-frame/`, build command `node run-frame/build.mjs`, output from `.vercel/output`) on a separate registrable domain.
3. Google OAuth client with the Supabase callback URL.
4. Email provider SMTP credentials in Supabase.
5. Ask the teacher's permission before uploading their slides, and tell students what the tutor logs.
