# 01 — Architecture

## Stack

| Layer                        | Choice                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| Web                          | Next.js App Router, TypeScript strict, Tailwind, shadcn/ui, Lucide                    |
| Editor                       | Monaco (`@monaco-editor/react`), fed by the compile service's analyze/complete/format |
| State                        | Zustand (client), server components + server actions for data                         |
| Animation                    | Motion (framer-motion), `canvas-confetti`                                             |
| DB / Auth / Files / Realtime | Supabase                                                                              |
| Web hosting                  | Vercel                                                                                |
| Compile Service              | Self-hosted DartPad `dart_services` (container; host decided at R4, ADR-003) — see 13 |
| Grading Runner               | Container with Dart + Flutter SDK running `dart test` / `flutter test` — see 13       |
| Run frame                    | Static page on a separate origin that runs compiled apps — see 13                     |
| Email                        | Custom SMTP (Resend/Postmark) wired into Supabase Auth                                |
| Rate limiting                | Upstash Redis (or a Postgres-backed limiter)                                          |
| Errors / analytics           | Sentry, PostHog                                                                       |

## Topology

```
Browser ──► Vercel: Next.js (pages, server actions, /api/*)
   │            ├─► Supabase (Postgres + RLS, Auth, Storage, Realtime)
   │            ├─► Compile Service   /api/code/*  (analyze · format · complete · compile · hot reload)
   │            └─► Grading Runner    /api/submit, validation gate (signed requests)
   └─► Run frame (separate origin) ◄─ compiled JS via postMessage → phone preview
Live Class: Supabase Realtime broadcast channel live:<sessionId>
```

Nothing that compiles, runs or tests Dart/Flutter executes inside the Next.js process.

## Superseded, do not reintroduce

- **The regex "AST" engine and "FlutterLite".** An early build graded and previewed code by string matching. It was fake: keyword-stuffed code passed, real code failed. Every preview is real compiler output and every grade is a real test run. If an audit finds either name, or an endpoint whose behavior is described with an "or", treat it as a live bug.
- **Per-run `flutter build web` for previews.** Too slow (10–40 s) and impossible on Vercel. Replaced by the compile service with hot reload. Full builds return later only for multi-file project export.
- **The single-enrollment / no-catalog model.** Replaced by public + private courses with many enrollments per user (00, 06).

## Route map

| Area                                                                                                                                                                                                 | Routes                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public                                                                                                                                                                                               | `/`, `/about`, `/changelog`, `/terms`, `/privacy`, `/courses` (catalog), `/s/[slug]` (shared snippet), `/u/[username]` (public profile)                                                                                                        |
| Auth                                                                                                                                                                                                 | `/login`, `/signup`, `/verify`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/onboarding`                                                                                                                                         |
| Learner                                                                                                                                                                                              | `/dashboard`, `/courses/[slug]`, `/courses/[slug]/items/[itemId]`, `/sandbox`, `/leaderboard`, `/settings`, `/live/[sessionId]` (viewer)                                                                                                       |
| Teacher                                                                                                                                                                                              | `/teach`, `/teach/new`, `/teach/[courseId]` (+ tabs), `/teach/[courseId]/items/[itemId]`, `/live/[sessionId]` (host)                                                                                                                           |
| Admin                                                                                                                                                                                                | `/admin` (public course management)                                                                                                                                                                                                            |
| API                                                                                                                                                                                                  | `/api/code/{analyze,format,complete,document,compile,reload}`, `/api/submit`, `/api/teach/validate-quest`. Joining and enrolling go straight to the rate-limited RPCs `join_course_by_code` / `enroll_public` (06), so there is no `/api/join` |
| Old `/faculty` → `/teach`, `/quest/[slug]` → `/courses` (v1 quest slugs don't map to item ids), `/profile/[username]` → `/u/[username]` (redirects in `next.config.ts` and `app/(app)/profile`, R3). |

## Repository layout (target)

```
app/                    routes above; (marketing), (auth), (app), (teach) route groups
components/ui           neo-brutalist primitives (existing)
components/code-runner  Monaco + phone frame + console (one component, many entry points)
components/course       path view, item viewers, catalog cards
components/teach        builder, editors, roster, insights, gradebook
components/live         host bar, viewer mirror, replay scrubber
lib/supabase            clients, types, middleware helpers
lib/code                compile/runner clients, error-translation table
lib/auth                identifier resolution, rate limits
content/                public "Dart & Flutter Foundations" source (synced by admin script)
services/compile        Dockerfile + config for the pinned dart_services (dart-pad commit 8f0ff6e + Flutter 3.47.5)
services/runner         grading runner (Dockerfile + small HTTP server)
run-frame/              static run frame (deployed to its own origin)
supabase/               migrations, seed, tests (pgTAP)
docs/                   specs, decisions (ADRs), verification reports
.claude/                skills + subagents for Claude Code
```

## Key risks

| Risk                                            | Mitigation                                                                                                              |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Compile service cold starts during a lecture    | Min 1 warm instance; content-hash caching; measured in R0                                                               |
| Version drift between compiler and frame assets | One pin for both (dart-pad commit + Flutter version, ADR-003); upgrades are deliberate PRs (skill `code-runner-change`) |
| Untrusted code                                  | Run frame on separate origin; runner isolation + limits (07)                                                            |
| Self-selected "Teacher" abused                  | All teacher powers are scoped to owned courses; public courses admin-only (00)                                          |
| Email not delivered → no one can sign up        | Custom SMTP is part of R2, not launch polish                                                                            |
| Agent claims "done" without proof               | `verify-phase` skill + independent `verifier` subagent + human stop after every phase                                   |
