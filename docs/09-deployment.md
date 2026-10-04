# 09 — Deployment & Ops

## Environments

| Env     | Web            | DB                   | Compile Service                    | Grading Runner             | Run frame                           |
| ------- | -------------- | -------------------- | ---------------------------------- | -------------------------- | ----------------------------------- |
| local   | `pnpm dev`     | `supabase start`     | Docker (`services/compile`)        | Docker (`services/runner`) | local static server on another port |
| staging | Vercel preview | Supabase dev project | Cloud Run/Fly staging              | Cloud Run/Fly staging      | separate Vercel project/subdomain   |
| prod    | Vercel prod    | Supabase prod        | Cloud Run/Fly prod, min 1 instance | Cloud Run/Fly prod         | `run.<domain>`                      |

## Env vars (never commit; `.env.example` lists them all)

Web: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `COMPILE_SERVICE_URL`, `RUNNER_URL`, `RUNNER_SIGNING_SECRET`, `NEXT_PUBLIC_RUN_FRAME_ORIGIN`, `NEXT_PUBLIC_CONTACT_EMAIL` (shown on /terms and /privacy), `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`.
Local only (never set in Vercel): `DEV_DEMO_EMAIL`, `DEV_DEMO_PASSWORD` for the dev sign-in button; the server action refuses it in production anyway.
Auth rate limits (doc 07) live in Postgres (`check_rate_limit`, R2), so no Redis is needed for them. Add Upstash only if a later phase needs it (e.g. compile-proxy limits).
Runner: `RUNNER_SIGNING_SECRET`. Compile service: optional `REDIS_URL`.
Supabase Auth (dashboard, not env): Google + GitHub provider keys, redirect URLs for localhost/staging/prod, custom SMTP credentials, email templates.

## Supabase Auth dashboard settings (per project; dev and prod kept in sync by hand)

`supabase/config.toml` sets these for the local stack only. Hosted projects need them in the dashboard:

- Authentication → Sign In / Providers → Email: Confirm email **on**, Secure email change **on**, Secure password change **on**, Email OTP expiration **600** s, OTP length **8** (must match `lib/auth/codes.ts`), Minimum password length **10**, leaked-password protection **on** if the plan has it.
- Authentication → Sign In / Providers: **Allow manual linking on** (Settings → link Google/GitHub). Google on; GitHub on once its OAuth app exists.
- Authentication → Emails → Templates: paste `supabase/templates/{confirmation,recovery,email_change,reauthentication}.html` with the subjects from `config.toml`.
- Authentication → Emails → SMTP: custom SMTP (ADR-004). Minimum interval 60 s.
- Authentication → Rate Limits: emails/hour ≥ 100 (≥ 150 once on the real provider). Sign-in/sign-up limits are **per IP**, and all app auth calls come from the web server, so a class-sized burst needs a higher sign-in/sign-up limit: **150 / 5 min** (set on dev 2026-10-04; use the same on prod). Token verifications stay at **30 / 5 min**. Do **not** raise _token verifications_: it's the main brake on guessing email codes via direct API calls (doc 07).
- Authentication → URL Configuration: Site URL and redirect URLs `<origin>/auth/callback` for each environment.

## 👤 One-time setup only a human can do

1. Buy a domain (needed for sending email and for the run-frame subdomain).
2. Email provider (Resend or Postmark): verify the domain (SPF/DKIM DNS records), create SMTP credentials, paste them into Supabase → Auth → SMTP.
3. Google Cloud console: OAuth client (web), authorized redirect = Supabase callback URL. GitHub: OAuth app, same callback.
4. Cloud Run (or Fly) account with billing, for the two containers.
5. Vercel: project for the web app + one for the run frame; env vars per environment.
6. Sentry + PostHog projects.

## Pipeline

Push/PR → CI (lint, typecheck, unit, pgTAP, Playwright smoke, malicious-sample suite, secret scan) → Vercel preview → review → merge to `main` → prod. DB migrations are applied by CI to prod after merge, never from an agent session. Container images built in CI, tagged with the git SHA; the web app pins the service versions it talks to.

## Cost notes (verify at launch)

Vercel and Supabase free/pro tiers cover a pilot. The main variable cost is the compile service kept warm (one small-to-medium instance with 2–4 GB RAM; size it from the R0 spike) plus the grading runner (scale to zero between submissions). Content-hash caching keeps a 60-student Live Class to roughly one compile per edit.

## Observability

Sentry on web + both services; PostHog funnels: signup → onboarding done → first course joined → first quest passed; teacher: course created → first student joined → first live session. Uptime checks on web, compile, runner. Alerts on error rate and p95 compile latency.

## Launch checklist

- [ ] Domain, HTTPS, email domain verified (SPF/DKIM), custom SMTP live, real-inbox signup test passed
- [ ] OAuth redirect URLs set for prod
- [ ] RLS pgTAP suite green on prod schema; service key and signing secret absent from client bundle
- [ ] Compile service warm instance on; runner malicious-sample suite green against prod
- [ ] Backups/PITR on; one restore rehearsed
- [ ] Terms + Privacy published
- [ ] Live Class tested with ≥20 concurrent viewers
- [ ] Pilot class feedback triaged

Carried from R2 (accepted as a conditional pass on 2026-10-02). These are human-only, and **all three are required before the pilot**, not just before public launch:

- [ ] Gmail SMTP on dev (interim, ADR-004), then a real-inbox sign-up (8-digit code) and forgot/reset password with `+alias` addresses. Screenshots go in `docs/verification/R2/`.
- [ ] Google sign-up against dev → onboarding (username pre-suggested) → dashboard; link/unlink Google in Settings → Account.
- [ ] GitHub OAuth app created and keys pasted into Supabase; GitHub sign-in and link/unlink tested.

R9 hardening, to revisit:

- [ ] **Private-class XP on the global leaderboard.** R3 decision: XP earned in private classes counts toward the global board. Abuse is bounded by the 150-XP cap per item and by owners never earning XP in their own course, but a teacher could still enroll sock-puppet students. Before launch, check the dev/pilot data (top global XP vs. class sizes and join times). If farming shows up, count only public-course XP globally or add flagged-account exclusion (doc 04 anti-abuse).
