# 4RGE v3 — Build Plan

Spec: `00-vision.md`. Branch: `v3` (the old R0–R4 work is preserved on `rebuild`).
The human asked for the whole rebuild to run end to end (2026-10-09), so phases run back to back; each still ends with evidence in `docs/verification/V<n>/`.

## Routes

| Area    | Route                                                                           | Screen                                                |
| ------- | ------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Public  | `/`                                                                             | Landing (3D hero, how it works, for teachers)         |
| Auth    | `/login` `/signup` `/verify` `/forgot-password` `/reset-password` `/onboarding` | Auth + onboarding (student: username → code)          |
| Student | `/classes`                                                                      | My classes + join by code                             |
|         | `/c/[classId]`                                                                  | Topic map                                             |
|         | `/c/[classId]/t/[topicId]`                                                      | Topic room (Understand · Examples · Practice + tutor) |
|         | `/c/[classId]/x/[exerciseId]`                                                   | Practice workspace (editor, run, Check, tutor)        |
|         | `/c/[classId]/exams/[examId]`                                                   | Exam prep                                             |
|         | `/settings`                                                                     | Account                                               |
| Teacher | `/teach`                                                                        | Classes                                               |
|         | `/teach/[classId]`                                                              | Class pulse                                           |
|         | `/teach/[classId]/lectures`                                                     | Lectures + upload                                     |
|         | `/teach/[classId]/lectures/[lectureId]`                                         | Review editor (topics sidebar, sections, publish)     |
|         | `/teach/[classId]/students`                                                     | Students × topics grid, CSV                           |
|         | `/teach/[classId]/exams`                                                        | Exam prep sets                                        |
|         | `/teach/[classId]/settings`                                                     | Name, join code, archive                              |
| Legal   | `/privacy` `/terms`                                                             |                                                       |

## Phases

### V0 — Cleanup

Delete everything §8 of the spec lists (catalog, sandbox/snippets, public profiles, leaderboard, dashboard, items workspace, gamification, notifications, about/changelog, GitHub OAuth, self-learner, compile service, content pipeline, spikes, root backups). Archive v2 docs. Rewrite `CLAUDE.md`.
**Done when:** `pnpm lint`, `tsc --noEmit`, `pnpm test` pass; no route or import references removed features.

### V1 — Design system "Forge" + landing + auth

New visual identity (tokens, fonts, motion with GSAP, 3D hero with react-three-fiber), all `components/ui` rebuilt, new app shell, landing, auth screens. Reduced motion respected; 360 px works.
**Done when:** screenshots of landing, auth, shell at 1440 and 375 px; reduced-motion screenshot; lint/tsc/test pass.

### V2 — Database v3

One migration: drop removed tables/functions, add lectures, topics, examples, exercises, exercise_secrets, attempts, topic_progress, tutor_messages, flags, exams, pulse_reports, lecture-files storage. RLS + RPCs + pgTAP for every new policy. Regenerate types.
**Done when:** `supabase db reset && supabase test db` green.

### V3 — Runner on DartPad + Checks

Point compile/analyze/format/reload at `stable.api.dartpad.dev`; delete `services/compile`. Input box for `stdin`. Check harness: Dart (`expect`-style via `package:matcher`) and Flutter (drives the live widget tree). `/api/code/check` composes hidden checks server-side.
**Done when:** unit tests for composition; e2e: a Dart check and a Flutter check pass and fail correctly in the real browser.

### V4 — AI layer (Gemini)

Server-only Gemini client (model from `GEMINI_MODEL`), lecture import (PDF text per slide → topics from outline → slide check → drafts per topic), tutor (streaming, daily quota, logging, taught-so-far, never the solution), error explanation + hint ladder, pulse summary.
**Done when:** unit tests with a mocked Gemini; one real import of a CSC 311 lecture when a key is available.

### V5 — Student app

Classes, topic map, topic room, practice workspace, tutor panel, exam prep, settings. Loading/empty/error states everywhere.
**Done when:** e2e: join by code → open topic → run example → fail then pass a Check → ask tutor (mocked) → exam prep.

### V6 — Teacher app

Classes, lecture upload + import progress, review editor with publish, students grid + CSV, exams, pulse, settings, flags.
**Done when:** e2e: create class → upload lecture (mocked AI) → edit → publish → student sees it; RLS proves students can't reach teacher data.

### V7 — Verify

Full lint/tsc/unit/pgTAP/e2e, screenshots, security review, verifier verdict, `docs/verification/V7/REPORT.md`.

### V8 — Course content as lecture packs

The human asked (2026-10-09) for the lectures to be written outside the app and the API key used only for tutoring. Lecture packs (`lib/teach/pack.ts`, `scripts/build-packs.mjs`, "Import a lecture pack" on the Lectures page) carry finished topics through the same save path as AI drafts. The CSC 311 packs live in the git-ignored `assets/pack` (teacher's material).
**Done when:** the demo pack e2e passes (import → every exercise verified in the browser → student sees it); every real pack validates, its console code passes on the Dart VM (`DART_VM=1`), its Flutter code analyzes clean, and `PACKS=assets/pack` verifies every exercise in the browser.
