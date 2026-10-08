# 4RGE Rebuild Plan (R0 → R9)

This plan reshapes the existing app into the product in `00-vision.md`: public 4RGE courses + private teacher courses, real auth, a real Flutter sandbox with hot reload, a Teach area with Live Class, and a deployable backend. It **reuses** what already works (design system, app shell, dashboard/leaderboard/profile UI, quest workspace, XP triggers) and **replaces** what doesn't (single-enrollment model, local-only compile/grade, auth gaps).

## How to run this plan (Claude Code)

1. One phase per session. Start with `/clear`, then: _"Read CLAUDE.md and docs/REBUILD-PLAN.md. Start phase R<n> in plan mode."_
2. Plan first, wait for approval, then implement task by task with a git commit per task on branch `rebuild`.
3. Finish a phase with the `verify-phase` skill: run the checks, save screenshots to `docs/verification/R<n>/`, have the `verifier` subagent audit the Definition of Done independently, and write `docs/verification/R<n>/REPORT.md`.
4. **STOP.** The human reviews the report and screenshots, then says "continue to R<n+1>". Never start the next phase on your own.
5. Items marked **👤 You do** are account/console steps only the human can do. If one blocks a task, say so and continue with the tasks that aren't blocked.

---

## R0 — Audit & spikes (no feature code)

**Goal:** know exactly what exists, and prove the two riskiest parts (real Flutter compile with hot reload, email delivery) before building on them.

- R0.1 Create branch `rebuild`. Write `docs/verification/R0/current-state.md`: every route, every table + RLS policy, where preview/compile/grading actually run today (file + function, stated plainly), and every occurrence of: `FlutterLite`, regex/AST validation, hardcoded `CSC311`/`CSC 311`, `classes`, the one-enrollment UNIQUE constraint, the missing-username banner, the demo bypass.
- R0.2 **Compile spike**: clone `dart-lang/dart-pad` at a pinned commit + Flutter version (dart-pad has no release tags; pinned to commit `8f0ff6e`, Flutter 3.47.5), run `pkgs/dart_services` locally (Docker), compile the Counter template via the full-compile endpoint and a text change via the hot-reload endpoint. Port DartPad's frame bootstrap into a throwaway page and prove: app renders, hot reload keeps the counter value, console output arrives via `postMessage`. Record cold/warm latency, container memory, image size.
- R0.3 Write `docs/decisions/ADR-003-compile-service.md` (pinned commit + Flutter version, endpoints used, hosting options Cloud Run vs Fly, memory, cost estimate) and `ADR-004-auth-email.md` (email OTP via custom SMTP provider).
- **DoD:** current-state doc complete; spike screenshots before/after hot reload with the counter value preserved; both ADRs written.
- 👤 **You do:** nothing yet; review the audit.

## R1 — Database v2 + data migration

**Goal:** the schema in `06-database.md`, live on the dev project, with existing data carried over.

- R1.1 Migration: v2 enums, tables, views, indexes, helper functions, RPCs, storage buckets + policies.
- R1.2 RLS policies exactly per 06's table, plus pgTAP tests: stranger can't read a private course or list it; enrolled student can; student can't read `quest_secrets`/`quiz_secrets`; teacher A can't read teacher B's roster or submissions; only admin can make a course public; `join_course_by_code` works only for published courses with codes enabled.
- R1.3 Data script per 06 §Migration: public "Dart & Flutter Foundations" course, private CSC 311 course, progress + enrollments + roles mapped. Print row counts before/after.
- R1.4 Regenerate types. The app will partly break against v2; that's expected and fixed in R2–R3. Keep v1 tables until R3 is done.
- **DoD:** `supabase test db` green; migration applies cleanly on a fresh local DB; row-count report matches.
- 👤 **You do:** approve running the data script against the dev project.

## R2 — Auth & onboarding

**Goal:** everything in `11-auth-and-onboarding.md`.

- R2.1 `/login` redesign (email-or-username, Google, GitHub, forgot link, generic errors, rate limit, dev-only bypass enforced server-side).
- R2.2 `/signup` → `/verify` (8-digit code) → `/onboarding` (type → profile → first move), shared by email and OAuth users.
- R2.3 `/forgot-password`, `/reset-password`, `/auth/callback` routing.
- R2.4 Middleware gates in 11's order; remove the missing-username banner and any path that skips onboarding.
- R2.5 Settings → Account: password, linked providers, email change, account type, sign out everywhere, export data, delete account.
- R2.6 `/terms` and `/privacy` pages (plain, honest, short).
- Visual: keep the neo-brutalist system; the auth screens use the two-column layout (brand panel + form card) and a step progress bar. Smooth transitions between steps, inline validation, no full-page reloads between wizard steps.
- **DoD:** all acceptance checks in 11 pass; Playwright screenshots of every screen and error state; email flows tested with local Supabase's mail catcher and, once SMTP is set, a real inbox.
- **Status:** conditional pass (2026-10-02). SMTP real-inbox checks, Google sign-up on dev and GitHub OAuth are pending and required before the pilot; they are tracked in 09's launch checklist.
- 👤 **You do:** create a Google OAuth client and a GitHub OAuth app, add their keys + redirect URLs in Supabase; set up custom SMTP (Resend or Postmark; needs a domain you own) and paste the 8-digit-code email templates Claude Code writes into Supabase Auth → Email Templates.

## R3 — Learner experience (multi-course)

**Goal:** a learner can find courses, join by code, and study across several courses.

- R3.1 Role-aware app shell: learners see Dashboard · Courses · Sandbox · Leaderboard; teachers also see **Teach**. Bell for notifications.
- R3.2 `/courses` catalog: public published courses (cards with progress if enrolled) + a prominent **Join with code** box (preview course name → confirm → join). Private courses never appear.
- R3.3 `/courses/[slug]` course page: header (code label, title, teacher, progress), path view (modules → item nodes: done/next/locked/due), tabs for Announcements and course Leaderboard, a "Live now" banner when a session is live.
- R3.4 Item pages: lesson (markdown, Run buttons on code blocks, wired in R4), material (PDF viewer), practice (sandbox-backed, wired in R4), quest (existing workspace adapted to `course_items`), quiz.
- R3.5 `/dashboard`: all enrolled courses with next item + progress, "due soon", live banner, XP/streak/rank strip, recent achievements. Empty state = two big actions (**Browse courses**, **Enter class code**) + "Open the sandbox".
- R3.6 Leaderboard: global and per course, public profile fields only. Public profile `/u/[username]`.
- R3.7 Remove every hardcoded course reference and v1 table usage; then a separate migration drops v1 tables.
- **DoD:** a fresh self-learner enrolls in the public course; a student joins CSC 311 by code and sees both courses on the dashboard; grep shows zero hardcoded course references outside seed/content files. Carried from R2: `/courses` (catalog view) becomes a public route (doc 11 gate 1; `lib/auth/gates.ts`).

## R4 — Compile service, run frame, sandbox

**Goal:** `13-sandbox-and-compile.md` §1–3, deployed, not just local.

- R4.1 Compile service container (pinned commit + Flutter version from ADR-003: dart-pad commit `8f0ff6e`, Flutter 3.47.5) deployed to staging; `/api/code/*` proxy routes with auth, rate limits, size caps, and content-hash caching.
- R4.2 Run frame on a separate origin, ported from DartPad's frame bootstrap, with origin-checked messages.
- R4.3 Shared `<CodeRunner>` component: Monaco (analyze squiggles, completion, hover, format) + phone frame + console, Run / hot reload on save / Restart, Dart-only console mode.
- R4.4 `/sandbox` with templates, snippets (save, list, fork), share `/s/[slug]` (click-to-run for others' code), local draft recovery.
- R4.5 Wire `<CodeRunner>` into Flutter quest previews, practice items, and lesson Run buttons. Delete the per-run `flutter build web` preview path.
- **DoD:** all acceptance checks in 13 §Acceptance, run against the deployed staging URL from a real phone as well as desktop.
- **Hosting decided at R4:** Cloud Run, min instances 0, warmed before class (ADR-003 §5, doc 09).
- 👤 **You do:** create the GCP project (billing, Cloud Run, Artifact Registry, a deploy identity for GitHub Actions) and the run-frame Vercel project; add the env vars from doc 09 (`COMPILE_SERVICE_URL`, `COMPILE_SERVICE_TOKEN`, `NEXT_PUBLIC_COMPILE_ARTIFACTS_URL`, `NEXT_PUBLIC_RUN_FRAME_ORIGIN`, `RUN_FRAME_PARENT_ORIGINS`).

## R5 — Grading runner + submissions

**Goal:** grading works on a deployed app and is trustworthy.

- R5.1 Grading runner container (13 §4) deployed to staging; signed requests only; isolation + limits per 07.
- R5.2 Submit route: auth, rate limit, load test code from `quest_secrets` server-side, call runner, store submission with `error_key`, award XP via `award_xp` (idempotent), update progress, return per-check results.
- R5.3 Error-translation table (compiler/runtime message → `error_key` + plain-English explanation), shared with the sandbox console. R4 seeds `lib/code/errors.ts` with the common patterns for the console; R5.3 adds `error_key` and the grading-side patterns.
- R5.4 Validation-gate endpoint (solution passes all, starter fails ≥1, within limits) → sets `validated_at`. Re-run it for all migrated quests.
- R5.5 Malicious-sample suite (infinite loop, memory bomb, huge output, file read, network, disallowed imports) in CI.
- **DoD:** keyword-stuffed non-working submission fails; correct solution passes; resubmitting never double-awards XP; malicious suite contained; all migrated quests validated.

## R6 — Teach area: courses & content

**Goal:** `12-teaching.md` create-course, Content, Students, Announcements, Settings.

- R6.1 `/teach` list + `/teach/new` wizard (+ "start from 4RGE template" copy).
- R6.2 Builder: modules and items with drag reorder, publish toggles, due dates, release dates.
- R6.3 Item editors: lesson (markdown + preview + runnable code blocks), material (PDF upload + in-app viewer + detected code examples checklist), practice (embedded `<CodeRunner>` + optional solution reveal), quiz.
- R6.4 Students tab: big join code for the projector, copy, rotate, enable/disable, roster, remove.
- R6.5 Announcements → course page + notifications. Publish/unpublish/archive course.
- **DoD:** as a new teacher: create "CSC 311", add Week 1 with a lesson, a lecture PDF, and a practice item, publish, share code; as a student in another browser: join and complete the practice. Teacher sees the student on the roster. Carried from R2 (doc 11 acceptance): Teacher A opening Teacher B's `/teach/[courseId]` gets a 404, not a permission page.

## R7 — Graded quests by teachers, gradebook, insights

- R7.1 Quest editor (instructions, starter, solution, tests, track, test templates, required failure reasons) with **Validate** button and publish blocked until the gate passes.
- R7.2 Gradebook table + CSV export.
- R7.3 Insights: completion by module/item, not-started, stuck students, common errors grouped by `error_key`.
- **DoD:** a teacher-written quest can't be published while its starter passes; once valid, a student's failing submission shows the teacher's failure reason; the CSV opens correctly in Excel/Sheets.

## R8 — Live Class

- R8.1 Go live from a course; host view = `<CodeRunner>` + live bar (viewer count, pin checkpoint, end).
- R8.2 Viewer view: real-time mirror (Supabase Realtime broadcast), Fork into own sandbox, Back to live, checkpoints list; "Live now" banners + notification.
- R8.3 Snapshots every 30 s and on pin; on end, a Replay item with a timeline scrubber is added to the chosen module.
- **DoD:** two browsers: teacher edits and saves, student sees the code and phone update within ~1 s; student forks and edits without affecting the teacher; replay steps through the session.

## R9 — Hardening, landing refresh, launch

- R9.1 Landing page rewrite around **Learn · Play · Teach**, a For Teachers section/page, and honest copy (no "Trusted by" until a class has actually adopted it).
- R9.2 Security pass by the `security-reviewer` subagent against 07; fix all highs. Includes (deferred from R2): Supabase Auth CAPTCHA (Cloudflare Turnstile) on sign-up, sign-in, recover and OTP, with the token passed from our forms; `import 'server-only'` on the service-role client; CSP `img-src` pinned to our Supabase project.
- R9.3 Sentry (web + both services), PostHog key events (signup_completed, course_joined, quest_passed, live_joined), uptime checks.
- R9.4 Playwright E2E suite for the critical flows in 08; CI gates.
- R9.5 Production deploy: domain, Vercel prod env, compile + runner prod services, Supabase prod project via migrations, backups on.
- **DoD:** launch checklist in 09 all ticked.

## Later (not in this plan)

Growing the public course to ~60 quests (03) with the `write-quest` skill (after R5, so each passes the real gate), AI draft assistant from lecture PDFs (12 §AI), multi-file projects with full `flutter build web` export, co-teachers/TAs, LMS sync, Arabic UI/RTL, verified-educator badge.

## Report template (`docs/verification/R<n>/REPORT.md`)

```
# R<n> report
## Done (each DoD item → evidence: file/commit, command output, screenshot path)
## Not done / blocked (why, and what the human needs to do)
## Deviations from the plan (what and why)
## Verifier subagent verdict (pasted, unedited)
## How to check it yourself (3–6 steps the human can click through)
```
