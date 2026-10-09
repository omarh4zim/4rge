# V7 — Verification report (4RGE v3)

Date: 2026-10-09 · Branch: `v3` · Spec: `docs/00-vision.md` · Plan: `docs/V3-PLAN.md`

## Static checks

| Check                                                                                                  | Result                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                                                                                            | clean                                                                                                                                                                                                                  |
| `pnpm exec tsc --noEmit`                                                                               | clean                                                                                                                                                                                                                  |
| `pnpm test`                                                                                            | 9 files passed, 1 skipped · 79 tests passed, 4 skipped (the live ones)                                                                                                                                                 |
| `DARTPAD_LIVE=1 pnpm exec vitest run __tests__/dartpad.live.test.ts`                                   | 4 passed (composed Dart + Flutter programs compile on the real DartPad backend)                                                                                                                                        |
| `supabase db reset && supabase test db`                                                                | Files=7, Tests=119, Result: PASS                                                                                                                                                                                       |
| `E2E_PROD=1 PW_CHANNEL=chrome pnpm exec playwright test` (production build, real DartPad, `AI_FAKE=1`) | 34 passed. The 4 `runner.spec.ts` tests drive `/dev/runner`, which production builds 404 by design: they are now skipped there, and a new test proves the 404 (`security-headers.spec.ts`: 3 passed with `E2E_PROD=1`) |
| `PW_CHANNEL=chrome pnpm exec playwright test e2e/runner.spec.ts` (dev server)                          | 4 passed                                                                                                                                                                                                               |
| Secrets in the client bundle                                                                           | The service-role key value has 0 hits in `.next/static` (67 files). `GEMINI_API_KEY` appears only as a name in the teacher's "AI isn't set up" message. No Gemini key exists locally yet.                              |

## Done, by phase

- **V0 Cleanup.** Catalog, sandbox/snippets, public profiles, leaderboard, dashboard, items workspace, XP/streaks/achievements, notifications, GitHub OAuth, self-learner, compile service and content pipeline are gone. A sweep of `app`, `components` and `lib` finds no references (only reserved usernames such as `quest`). v2 docs are in `docs/archive/v2/`.
- **V1 Forge design.** New tokens, fonts, GSAP motion and a react-three-fiber widget-tree hero; all of `components/ui` rebuilt; new shell, landing, auth and onboarding. Screenshots: `V1/01`–`17`, including 375 px and reduced motion.
- **V2 Database.** Migrations `20261008225311_v3_tutor`, `20261009000358_v3_class_cards` and `20261009004446_v3_select_own_new_rows`. Every new table has RLS, and `exercise_secrets` has no client policies. pgTAP files `01`–`07`.
- **V3 Runner + Checks.** Compile, analyze, format and reload run on Google's public DartPad backend, with no server to pay for. There's an Input box for `stdin`. Checks run the student's program for real: Dart checks assert on values and output, and Flutter checks type into the live widget tree and tap buttons. A keyword-stuffed fake fails. Screenshots: `V3/01`–`03`.
- **V4 AI.** A server-only Gemini client (JSON schema output and streaming).
  - Lecture import: PDF → slide text → outline → topic drafts. Each slide's code is analyzed, and an AI fix is offered for review, never applied silently.
  - Tutor: grounded in the class's material, streaming, with a daily quota and logging. Plus error explanation, Explain-it feedback and a pulse summary.
  - Tested with a fake model (`AI_FAKE=1`).
- **V5 Student app.** My classes and join by code, topic map, and topic room: slides, quick checks, walkthrough, predict, and run with input. Also the practice workspace (real Checks, hint ladder, "explain this problem"), tutor panel and sheet, exam prep, and 360 px layouts. Screenshots: `V5/01`–`14`.
- **V6 Teacher app.** Classes, and lecture upload with live import progress. The review editor covers topics, sections, quick checks, slide-check fixes, and exercises verified by running their solution in the browser. Plus publish, students grid and CSV, pulse with AI summary, exam sets, settings and flags. Screenshots: `V6/01`–`08`.
- **V7 Verify** (this report).
  - Privacy and terms rewritten for v3: Gemini, DartPad, what the teacher sees, delete-only.
  - Obsolete e2e checks removed (data export) or updated (run-frame CSP now allows Flutter's CanvasKit CDN, new onboarding copy).
  - "Check my prediction" now waits for the editor to load; before, a click during loading silently did nothing.
  - The import pipeline re-checks lecture ownership on every step.
  - A production build answers `/dev/runner` with a 404 (new e2e test).

## Security spot checks (inline; the `security-reviewer` agent was not run)

- The service-role client is used only in server actions, route handlers and `server-only` modules.
- `GEMINI_API_KEY` is read only in `lib/ai`.
- Every `/api/teach/*` route re-checks ownership: `requireClassOwner` for the CSV, and `loadLecture` (lecture's `courses.owner_id` = caller) for extract, outline and generate.
- e2e (`teacher.spec.ts`): another teacher gets 404 on a class's pages and its CSV, and a student is redirected away from `/teach`.
- pgTAP: students can't read `exercise_secrets`, unpublished lectures or topics, other classes, or other students' attempts or tutor messages; strangers can't preview or list classes.
- The run frame sends its own CSP and is framable only by the app.

## Not done

- **A real import of CSC 311 lectures (V4 Done-when): started, not finished.** The human added a key on 2026-10-09, and `e2e/import-real.spec.ts` (REAL_AI=1) ran lecture 4 twice. Slide extraction and the outline (7 topics) worked. That run found and fixed three bugs:
  - Gemini 503s ("high demand") failed the import outright. The client now retries, then falls back to `gemini-3.5-flash`.
  - Every topic draft got a 400: Gemini rejects zod's `maximum: 9007199254740991` and the nested `maxItems`. Fixed and confirmed against the real API with a synthetic prompt.
  - A lecture whose topics all failed stayed "generating" forever. It now settles to failed or ready.

  It stopped there because the key is on the **free tier** (quota `generate_content_free_tier_requests`, 5 requests/minute). That is too slow for an import, and on the free tier Google may use prompts to improve its products. Not one topic has been written by the real model yet, so lesson quality is unproven. Next: enable billing on the key's project, then rerun the spec for one Dart and one Flutter lecture.

- **Independent verifier and security-reviewer agents.** Not run; available on request.
- **Hosted setup** (`docs/09-deployment.md` § human setup): Vercel projects, Google OAuth, SMTP, and pushing the migrations to the dev project. Each needs the human, and the push needs their explicit "push".

## Deviations

- Compilation uses Google's public DartPad backend rather than a self-hosted `dart_services`, to keep hosting at $0. That means it has no uptime guarantee and only DartPad's package set: `flutter_test`, Firebase, `sqflite` and `path_provider` aren't available. The client retries once on a blip.
- Flutter Checks drive the live widget tree in the browser through a small harness rather than `flutter test`, since `flutter_test` isn't available on DartPad. Results come from real execution, not text matching.
- In the browser, whole-number doubles print without `.0` (`83` rather than `83.0`). Exercise outputs are written for the web runtime.

## Handout issues found while building fixtures (tell the teacher)

- Slide 21 (`MyTextField`) and the in-class OOP code have code errors.
- `Dart-Exercise-Solution`: the expected total is shown as 75.5, but the given data sums to 83.
- A few slide labels in the handout don't match the slides.

## How to check it yourself

1. `supabase start`, then `pnpm dev` and `pnpm frame:build && pnpm frame:dev`.
2. Sign up as a teacher at `/signup?role=teacher` (codes arrive in the local mail catcher), then create a class.
3. With `GEMINI_API_KEY` in `.env.local`, open Lectures and upload a CSC 311 PDF from `/assets` with its class code. Watch the import, review a topic, verify an exercise, then publish. Without a key, start the app with `AI_FAKE=1 pnpm dev` to see the flow with canned drafts.
4. In another browser profile, sign up as a student and join with the class code. Open the topic, run the example with input, fail and then pass a Check, and ask the tutor.
5. Back as the teacher, open Pulse and Students to see the student's levels and the anonymized questions.
