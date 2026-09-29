# 02 — Master Agentic Plan (Phase 0 → 11)

Legend: **Agent** = role file in `agents/`. **DoD** = Definition of Done. Each phase ends with a human review gate (✋) before the next starts.

**Status note:** an earlier build pass shipped Phases 1–4 with a UI shell and a fake regex-based grading/preview engine instead of real execution. The UI shell (Phase 2) is a legitimate starting point after a restyle pass. The fake engine is **not** — Phase 5 below replaces it entirely before any further content or gamification work builds on top of it.

## Setup (before Phase 0, ~30 min, human)

1. Create repo, open in Antigravity IDE.
2. Copy `docs/agents/*` → `.agent/rules/` and `docs/skills/*` → `.agent/skills/` (verify Antigravity's current folder convention; keep `docs/` as source of truth).
3. Connect MCP servers: **Supabase MCP** (scoped to a _dev_ project, ideally `--read-only` until Phase 3), **21st.dev Magic MCP** (UI components), **Context7/docs MCP** (up-to-date library docs), **GitHub MCP**. Store keys in the IDE secret store, never in the repo.
4. Create Supabase dev + prod projects, Vercel project (linked to GitHub), Sentry + PostHog projects.
5. **Pilot line-up:** identify the professor/class this targets first (per 00 §Audience). Ask for a syllabus or slide deck now — Phase 8 needs a real sample to build against, not a hypothetical one.

---

## Phase 0 — Spikes & Decisions ✋

**Goal:** de-risk real execution before building on it.

| Task                                                                                                                                       | Agent           |
| ------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| S1: Self-host `dart-services` (github.com/dart-lang/dart-services), compile a sample `main.dart` to JS, measure latency cold/warm          | runner-engineer |
| S2: Fly.io Machines PoC — Dart-only image, `dart test --reporter json` on a sample solution + hidden test file, measure per-run start time | runner-engineer |
| S3: Flutter-image Fly Machine — `flutter build web` on a small multi-file project, measure cold/cached time and image size                 | devops          |
| S4: Write `docs/decisions/ADR-001-compile-preview.md` and `ADR-002-test-runner.md`                                                         | architect       |
| **DoD:** ADRs merged; latency numbers recorded for all three; no fallback to text-matching approved under any latency pressure.            |

## Phase 1 — Scaffold & Agent Tooling

**Goal:** clean repo, CI, conventions.

- Next.js + TS strict + Tailwind + shadcn/ui + ESLint/Prettier + Husky/lint-staged
- Vitest + Playwright configured; GitHub Actions: lint, typecheck, unit, build
- `.env.example`, `docs/CHANGELOG.md`, ADR folder, PR template with DoD checklist
- Vercel preview deploys on every PR
  **Agent:** frontend-engineer + devops. **DoD:** empty app deploys to Vercel preview; CI green.

## Phase 2 — Design System & App Shell

**Goal:** top-tier look before features (see 05).

- Tokens (color/typography/spacing/radius/motion) in Tailwind config + CSS variables, dark-first with light theme
- Use **21st.dev Magic MCP** for: navbar, auth cards, pricing-free landing sections, command palette, toasts, progress rings, badges — then restyle every result to our tokens; stock-shadcn-looking screens are not done
- Landing page, auth pages (UI only), 3-pane learn layout with resizable panels + mobile tabbed layout
- Storybook (or `/dev/ui` route) with all components
  **Agent:** ux-designer → frontend-engineer. **DoD:** Lighthouse ≥95 perf/a11y on landing; layout works at 360px–1920px; panes verifiably resize; screens read as branded, not default-shadcn.
  **Status:** first pass exists — re-open this gate for a restyle pass (brand tokens, gradient/accent use) before treating it as closed.

## Phase 3 — Supabase: Schema, Auth, RLS

**Goal:** users, progress, content index (see 06).

- Migrations for all tables; RLS on every table; seed courses/quests index
- Auth: email+password, magic link, Google OAuth (GitHub optional); email confirm; password reset
- **Onboarding flow (post-signup, not on the signup form):** step 1 goal, step 2 experience level, step 3 **username** (checked live against `profiles.username` uniqueness), step 4 optional class join code, step 5 **enrollment confirmation** ("You're enrolled in [Track] — Let's Go") that auto-enrolls the user (by class code if given, else the default Dart Foundations track) before they ever see the dashboard — the dashboard must never render an "unenrolled" empty state
- **Role branch at auth callback, before onboarding runs:** `profiles.role` defaults to `'student'` on account creation — never chosen at signup. A pending, unexpired `teacher_invites` token consumed at signup/first-login sets `role = 'teacher'` instead, which skips the entire student onboarding flow above and routes straight to `/faculty` (see Tenancy Model in 00, and `teacher_invites` in 06). This must be enforced server-side (middleware + the route itself), not just by which nav link is rendered — a hidden link is not an access control.
- `profiles` auto-created via trigger with a temporary placeholder username, replaced at onboarding step 3
- Generate TS types (`supabase gen types`) into `/lib/supabase/types.ts`
- pgTAP RLS tests: user A cannot read/write user B's rows
  **Agent:** backend-db (uses Supabase MCP on **dev**). **DoD:** RLS test suite green; sign-up→onboarding→profile-with-username works end-to-end.

## Phase 4 — Lesson Engine & Editor

**Goal:** load a quest, edit, persist drafts.

- Content loader: `/content` → validated → synced into `quests` table (script `pnpm content:sync`)
- Left pane markdown (glossary tooltips, callouts, hint accordion w/ 3 levels)
- Monaco with Dart grammar, theme matching design system, autosave draft (debounced) to `quest_progress.draft_code`, Reset, keyboard shortcuts (Ctrl/Cmd+Enter = Run, Ctrl/Cmd+Shift+Enter = Submit)
- Quest navigation, locked/unlocked states
  **Agent:** frontend-engineer, curriculum-author (Quest 1 only). **DoD:** Quest 1 playable without run/tests.

## Phase 5 — Real Execution Engine (replaces the mock entirely) ✋

**Goal:** every "pass" means the code actually ran and actually did the thing — see `01-architecture.md` for the full spec.

- **A. Test Runner:** Fly Machine pool (Dart-only image), fresh machine per submission, student code + hidden `tests.dart` → `dart test --reporter json` → parsed structured results, machine destroyed after
- **B. Compile Preview:** self-hosted `dart-services` deploy, `/api/preview/compile` proxies student `main.dart` → compiled JS, debounced (~800ms) client-side, cached by content hash, rendered in a sandboxed iframe (`sandbox="allow-scripts"`, no `allow-same-origin`)
- Widget-tree/behavior assertions for UI quests: headless render of the compiled output (Playwright) checked server-side against the visible-check descriptions — not text pattern-matching
- `/api/quests/[id]/submit`: auth, rate limit (20/min/user), payload cap (50 KB), routes Track A → Runner, Track B/C → Compile Preview + headless check, records `submissions`
- Friendly error translator: maps real compiler/test errors → plain English + "what to try" (07/10)
- Remove `lib/runner/test-runner.ts` (regex engine) and `lib/flutterlite/*` (fake interpreter) once the above is live
  **Agent:** runner-engineer + backend-db. **DoD:** malicious-sample suite contained (07); a submission that only pattern-matches keywords with no working logic **fails**; Quest 1–3 (Track A + first Track B quest) grade correctly against real solutions and real wrong answers.

## Phase 6 — Gamification

**Goal:** the fun (see 04).

- XP awarding (server), levels/ranks, streaks (timezone-aware), hearts (optional), achievements, daily quest, confetti + sound (muted by default), celebratory modal, leaderboard (weekly, class-scoped)
- Profile page: heatmap, badges, rank, completed quests, shareable public profile
  **Agent:** backend-db + frontend-engineer + ux-designer. **DoD:** idempotent XP (resubmitting never double-awards); streak unit tests across timezones/DST.

## Phase 7 — Curriculum v1 (Tracks A + B)

**Goal:** ~60 quests, beginner-complete (see 03).

- Author via `skills/write-quest.md`; validate with `pnpm content:validate` (compiles solution, runs tests against solution _and_ against starter to ensure starter fails)
- Add glossary, "Explain like I'm new" blocks, checkpoint quizzes (multiple choice) per level, boss challenge per level
  **Agent:** curriculum-author (+ qa-engineer review). **DoD:** every quest passes validation against the **real** engine (Phase 5); 3 real beginners complete Level 1–3 in user test.

## Phase 8 — Syllabus Sequencing (Course Alignment) — NEW

**Goal:** turn "generic learning app" into "the tool built for this class." Sequencing only — no AI-generated quest content yet (that's a v2 decision, not this phase).

- Teacher upload: PDF/PPTX slides or a syllabus doc → Supabase Storage (`class_materials` table, see 06)
- Extraction pipeline: text/outline extraction from the upload (PDF text layer / PPTX slide titles+bullets) → topic list, in the order the professor teaches them
- Matching step: map extracted topics to existing quest catalog tags (no new content synthesized) — e.g. slide "Classes & Objects" → Track A Level 5 quests
- Output: a **suggested** per-class quest sequence (`class_syllabus_plan`), which the teacher reviews and confirms/reorders before students see it — the AI proposes, the teacher approves, nothing ships unreviewed
- Fallback: topics with no matching quest are listed as gaps for the teacher, not silently dropped or guessed at
  **Agent:** curriculum-author + backend-db + frontend-engineer. **DoD:** a real syllabus from the pilot class produces a sensible suggested order a teacher would actually accept with minor edits, not a rebuild.

## Phase 9 — Projects & Multi-Page App Builder

**Goal:** students build real, good-looking, multi-screen apps — this is now core to the product's identity, not a late add-on.

- File tree (create/rename/delete), tabs, `pubspec`-lite (allowed packages list), multi-file support (imports between project files, `Navigator`, named routes) via the Track C real Flutter build (Phase 5)
- Guided "project templates" (Todo, Quiz app, Recipe book, Expense tracker) with milestone checklist tests, chosen to look like real apps, not tutorials
- "Build Real App" button → runner compiles (`flutter build web`, cached) → progress bar → iframe (queue, per-user daily cap)
- Save/fork/share project (public URL, read-only view), export ZIP
  **Agent:** runner-engineer, backend-db, frontend-engineer. **DoD:** capstone template looks and behaves like a real multi-screen app, not a hello-world; share link works logged-out.

## Phase 10 — Classes, Teacher Tools, Polish

**Backlog, not yet scoped for a build pass:** letting a teacher author/edit their own quests (not just upload a syllabus to sequence the existing catalog) is a good idea and a real Phase 10+ candidate, but it's materially bigger than what's below — teacher-authored quests still need the same "starter fails, solution passes" validation as curriculum-author content, or broken graded quests ship straight to students. Write this down, don't build it opportunistically inside another pass.

- Teacher role: **create class** (name → generated join code, a real in-app action from `/faculty`, not only a seed script), roster, per-quest progress heatmap, stuck-student alerts, assign quests with due dates, CSV export
- Surfaces the Phase 8 syllabus upload + review UI as the teacher's first setup step for a new class
- AI tutor (optional, guarded): "Explain this error" / hint level 4, rate-limited, never gives full solution
- Accessibility pass (WCAG 2.2 AA), i18n scaffolding (EN first, AR/RTL-ready), reduced-motion, keyboard-only flow
- Empty/error/loading states, offline banner, onboarding tour
  **DoD:** axe-core zero critical; a teacher can upload a real syllabus, confirm a sequence, and run a class end-to-end.

## Phase 11 — Hardening & Launch

- Load test (k6): 200 concurrent submissions; Fly Machine pool autoscale settings
- Security review vs 07; backup/restore drill; Sentry alerts; status page
- Terms/Privacy (students may be minors — check local rules e.g. COPPA/GDPR-K), cookie consent
- Beta with the pilot class → iterate → wider launch
  **DoD:** launch checklist in 09 all ticked.

---

## Standing agent loop (every task)

1. Read task + relevant docs → 2. Plan in ≤10 lines → 3. Implement smallest slice → 4. Tests → 5. Self-review vs DoD → 6. Update CHANGELOG → 7. Open PR (small, one concern) → 8. Human reviews at ✋ gates.

**On self-grading:** an agent reporting "PASSED" on its own work is not a gate — DoD is met when the human (or qa-engineer agent reviewing independently, with fresh eyes on the actual diff) confirms it, not when the implementing agent says so.

## Parallelism map

- After Phase 2: **Phase 3 (DB)** ∥ **Phase 0 spikes** ∥ **Phase 7 content drafting** (content can be written before the engine is ready, just not validated until Phase 5 lands)
- Phase 4 needs 2+3; Phase 5 needs 3; Phase 6 needs 5; Phase 8 needs 7; Phase 9 needs 5+6.
