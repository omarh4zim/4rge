# R0.1 — Current state of the app (audit)

Audited on branch `rebuild` at baseline commit `622d46e` (2026-09-29). Every claim has a file:line. "Removed in" names the REBUILD-PLAN phase that fixes it.

**Short version:** the app is a single-course prototype. Compiling previews and grading both run as child processes of the Next.js server using the developer's local `flutter`/`dart` CLI, so neither works on Vercel. The compiled preview is served from the app's own origin. The RLS policies let any user give themselves XP, promote themselves to teacher, read every user's email, read every quest's test code, and join any class without a code. The migration files don't match the live dev DB, and they wouldn't apply cleanly to a fresh DB.

---

## 1. Routes

Gate = what `proxy.ts` → `lib/supabase/middleware.ts` does. The only gates are "no session on an app route → `/login?next=`" (`middleware.ts:34-42,70-79`) and "non-teacher on `/faculty` → `/dashboard`" (`middleware.ts:53-63`). **No** email-verified gate, **no** username/onboarding gate. Each profile lookup is an extra DB round-trip on every non-API request (`middleware.ts:46-50`).

### Pages (15)

| Route                     | File                                                  | Gate                                                  | Reads / writes                                                                                                                                                                           |
| ------------------------- | ----------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                       | `app/page.tsx`                                        | public                                                | static landing; copy claims "AST parsing" grading (`:507`) and hardcodes `professor@csc311` (`:402`)                                                                                     |
| `/about`, `/changelog`    | `app/about/page.tsx`, `app/changelog/page.tsx`        | public                                                | static                                                                                                                                                                                   |
| `/login`                  | `app/login/page.tsx` + `components/auth/AuthCard.tsx` | public                                                | sign-in + sign-up in one card; copy claims "Automated AST parsing" (`login/page.tsx:40`); **demo bypass** (`AuthCard.tsx:231-257`)                                                       |
| `/dev/ui`                 | `app/dev/ui/page.tsx`                                 | **public, also in production**                        | component gallery; renders `WorkspaceLayout` and `AuthCard`                                                                                                                              |
| `/invite/teacher/[token]` | `app/invite/teacher/[token]/page.tsx`                 | page checks session                                   | service role: validates token, then **on GET** sets `profiles.role='teacher'` and marks token used (`:58-69`). Check-then-update isn't atomic, so two tabs can redeem the same token     |
| `/dashboard`              | `app/(app)/dashboard/page.tsx`                        | session                                               | profiles, enrollments, quest_progress, quests (selects nonexistent `quests.xp`, `:132`), `user_achievements` (table not in migrations, `:164`); **missing-username banner** (`:198-210`) |
| `/courses`                | `app/(app)/courses/page.tsx`                          | session                                               | **lists every row of `classes` with its `join_code`** (`:20-23`)                                                                                                                         |
| `/courses/[id]`           | `app/(app)/courses/[id]/page.tsx`                     | session; redirects if not enrolled (`:31`)            | `classes`, `quests.*` (all quests, not per course; includes `test_code`, `:34-37`); `user!.id` non-null assertion (`:16`)                                                                |
| `/quest/[slug]`           | `app/(app)/quest/[slug]/page.tsx`                     | session                                               | `quests.*` incl. `test_code` (`:17-21`), draft from `quest_progress`; no enrollment/course check                                                                                         |
| `/leaderboard`            | `app/(app)/leaderboard/page.tsx`                      | session                                               | profiles top 50; class scope through the single enrollment (`:36-59`)                                                                                                                    |
| `/profile`                | `app/(app)/profile/page.tsx`                          | session                                               | redirects to `/profile/[username]`                                                                                                                                                       |
| `/profile/[username]`     | `app/(app)/profile/[username]/page.tsx`               | session (should be public `/u/[username]` per doc 11) | `profiles.*` (incl. `email`) (`:47`), quest_progress of another user                                                                                                                     |
| `/settings`               | `app/(app)/settings/page.tsx` + `SettingsClient.tsx`  | session                                               | client-side `profiles.update` (`SettingsClient.tsx:24-27`); "reset progress" is a placeholder `alert` (`:37-41`)                                                                         |
| `/faculty`                | `app/(app)/faculty/page.tsx` + `FacultyClient.tsx`    | session + teacher (middleware and page `:28`)         | **service role** reads classes/enrollments/progress/quests filtered by `teacher_id` (`:35-68`)                                                                                           |
| `/sandbox`                | —                                                     | session                                               | **no page exists**; nav links to it (`components/layout/AppShell.tsx:49`) → 404                                                                                                          |

### Route handlers (6) and server actions (2)

| Route                             | File                                      | Auth                                                                          | Notes                                                                                                                                                                                                                                                                             |
| --------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/compile`               | `app/api/compile/route.ts`                | **none**                                                                      | runs `flutter create` + `flutter build web` in the Next.js process (§3); no rate limit or size cap; temp dir never deleted (`lib/runner/flutter-compiler.ts:24`)                                                                                                                  |
| `GET /api/preview/[id]/[...slug]` | `app/api/preview/[id]/[...slug]/route.ts` | **none**                                                                      | serves build output from `os.tmpdir()` on the **app origin** (`:45-47`); `..` check only (`:40`)                                                                                                                                                                                  |
| `POST /api/quests/[id]/submit`    | `app/api/quests/[id]/submit/route.ts`     | session, **or** header `x-test-bypass` when `NODE_ENV=development` (`:24-29`) | service-role client built at module load (`:7-9`); runs `dart test` / `flutter test` in-process; inserts XP directly into `xp_events` with a hardcoded 20 XP (`:113-121`), not via `award_xp`; check-then-insert race (`:104-121`); no rate limit; leaks `error.message` (`:132`) |
| `POST /api/faculty/create-class`  | `app/api/faculty/create-class/route.ts`   | session + teacher role                                                        | service-role insert into `classes`; 6-char code from `Math.random` (`:48-51`)                                                                                                                                                                                                     |
| `GET /auth/callback`              | `app/auth/callback/route.ts`              | —                                                                             | code exchange; redeems `invite_token` cookie → teacher (`:23-57`); inserts a profile with **no username** and sends the user to `/dashboard` (`:66-84`); `next` param is not validated (`:9,88`)                                                                                  |
| `GET /api/auth/callback`          | `app/api/auth/callback/route.ts`          | —                                                                             | duplicate older callback; default `next=/course` (a route that doesn't exist) (`:8`)                                                                                                                                                                                              |
| action `signUpAndSetUsername`     | `app/actions/auth.ts`                     | —                                                                             | username check-then-signup race (`:18-43`); regex `^[a-z0-9]{3,15}$` differs from doc 11 rules (`:13`)                                                                                                                                                                            |
| action `enrollInCourse`           | `app/actions/enrollment.ts`               | session                                                                       | **joins any class by id with no code** (`:11-36`); upserts on `user_id`, so it replaces the one enrollment                                                                                                                                                                        |

---

## 2. Tables, RLS and functions (from `supabase/migrations/`)

Audited from the migration files only. The dev DB can't be checked in R0: no Supabase CLI is installed, and the MCP isn't used for this. The code uses objects the migrations never create (see "Drift"), so the dev DB was changed by hand.

| Table             | Created in                                                                                        | RLS policies (all `USING`/`WITH CHECK` shown)                                                                                                                         | Problems                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `profiles`        | `20240101000000…gamification.sql:36-44`; cols added `20260927000000_phase3_auth_profiles.sql:1-6` | SELECT `true` for **every role incl. anon** (`gamification:88-90`); UPDATE own `auth.uid()=id` with **no column restriction** (`:92-94`); INSERT own (`phase3:15-17`) | anyone can read all `email`s; a user can `update({role:'teacher', total_xp: 999999})` on their own row |
| `quests`          | `20240101000001…seed_curriculum.sql:3-17`; `track`,`slug` added `20260927100000…:14-17`           | SELECT `true` (`seed:21-23`)                                                                                                                                          | `test_code` stored on the public table → **tests readable by any client**                              |
| `quest_progress`  | `gamification:4-14`                                                                               | SELECT/INSERT/UPDATE own (`:54-64`)                                                                                                                                   | a user can mark any quest `completed` from the client                                                  |
| `submissions`     | `gamification:16-24`                                                                              | SELECT/INSERT own (`:67-73`)                                                                                                                                          | a client can insert fake `passed=true` rows                                                            |
| `xp_events`       | `gamification:26-34` (`UNIQUE(user_id,quest_id,reason)`)                                          | SELECT own; **INSERT own "(dev only)"** (`:83-85`)                                                                                                                    | **self-awarded XP** (trigger adds it to `total_xp`)                                                    |
| `classes`         | `20260927100000_enrollment_checkpoint.sql:23-29`                                                  | ALL for `teacher_id`; SELECT `true` "by join_code" (`:34-41`)                                                                                                         | every class and join code is listable → private courses are public                                     |
| `enrollments`     | `enrollment_checkpoint:46-56`, **`UNIQUE (user_id)` (`:55`)**                                     | SELECT/INSERT/UPDATE own (`:60-70`)                                                                                                                                   | one course per user; user can insert/update `class_id` to any class without a code                     |
| `teacher_invites` | `20260927131000_teacher_invites.sql:4-15`                                                         | none (service role only)                                                                                                                                              | OK                                                                                                     |

Functions / triggers:

- `update_total_xp()` SECURITY DEFINER, trigger `on_xp_event_inserted` AFTER INSERT on `xp_events`. It's defined three times with conflicting column names: `NEW.xp_amount` (`gamification:97-110`), then `NEW.amount` (`20260927000000_add_streak_count.sql:5-15`, `20260927110000_phase8_trigger.sql:3-17`). The table column is `xp_amount` (`gamification:31`), while the app inserts `amount` (`submit/route.ts:119`). `search_path` is not pinned on SECURITY DEFINER.
- `handle_new_user()` SECURITY DEFINER (`20260927130000_fix_role_default.sql:4-23`): casts to `public.user_role`, an enum **no migration creates**. **No migration creates the trigger on `auth.users`.** It also sets a fake `user_<id>` username, which contradicts the "no username" banner.
- No RPCs exist (`award_xp`, `join_course_by_code`, `resolve_username_email` are all absent).

**Migrations won't apply to a fresh DB:**

- `CREATE POLICY IF NOT EXISTS` (`enrollment_checkpoint.sql:34,39,60,64,68`) is not valid Postgres syntax.
- `user_role` is never created.
- Two files share version `20260927000000` (`…_add_streak_count.sql`, `…_phase3_auth_profiles.sql`).
- `20260927122617_add_streak_count.sql` is empty (0 bytes).
- The seed migration inserts TEXT quest ids, but `scripts/seed-csc311.ts:35` upserts UUID ids.

**Drift (code expects things the migrations don't create):**

- `user_achievements` (`dashboard/page.tsx:164`)
- `quests.xp` (`dashboard/page.tsx:132`)
- `xp_events.amount` (`submit/route.ts:119`)
- `types/supabase` (`components/courses/QuestMap.tsx:6`)
- the `handle_new_user` trigger

R1 builds v2 from `06-database.md` rather than repairing these.

---

## 3. Where preview, compile and grading actually run today

**Preview/compile (Track B "Run Preview"):**

- `components/editor/FlutterLitePreview.tsx:18-45` `handleRunPreview` → `POST /api/compile` → `lib/runner/flutter-compiler.ts:9` `compileFlutter()`.
- That spawns **`flutter create --platforms web --empty`** (`:15`) and **`flutter build web --profile`** (`:23`) with `child_process.exec` **inside the Next.js server process**, in `os.tmpdir()`. It only works on a machine with the Flutter SDK on PATH. On Vercel it fails: there's no Flutter SDK, and the filesystem is read-only apart from an ephemeral `/tmp`.
- Each run is a full release-mode build (tens of seconds). Temp directories are never cleaned up. There is no hot reload.
- The result is served by `GET /api/preview/...` from the **app's own origin**, inside `<iframe sandbox="allow-scripts allow-same-origin allow-popups">` (`FlutterLitePreview.tsx:152-156`). Student JS therefore runs same-origin with the app and can read its cookies/storage. This violates non-negotiable #8.
- The "FlutterLite" name is historical: the component calls the real compiler, and the old regex/AST "FlutterLite" renderer only survives in `spikes/s1-flutterlite/index.html`.

**Grading (Submit):**

- `components/layout/WorkspaceLayout.tsx:94-148` `handleSubmit` → `POST /api/quests/[id]/submit` → `lib/runner/test-runner.ts`:
  - `runDartTest()` (`:26-87`): writes files to temp, runs `dart pub get` then **`dart test --reporter json`**.
  - `runFlutterWidgetTest()` (`:131-185`): runs `flutter create --empty` then **`flutter test --machine`**.
- Both run in the Next.js process with no timeout, memory cap, network isolation or import allowlist. Student code runs with the server's privileges, including the service-role key in `process.env`.
- The track is picked by `quest.module === 'dart-foundations'` or by the test code containing `'package:test/test.dart'` (`submit/route.ts:48`). That's a hardcoded module name plus a string match.
- Tests come from the public `quests.test_code` column.
- Grading is a real test run, not a regex, but it can't run on Vercel and isn't sandboxed.

---

## 4. Occurrences checklist

| Item                                  | Where (file:line)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Removed in                           |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| **FlutterLite** (name)                | `components/editor/FlutterLitePreview.tsx:8`; `components/layout/WorkspaceLayout.tsx:7,255`; `spikes/s1-flutterlite/`; `docs/decisions/ADR-001-preview.md` (chose FlutterLite); `docs/skills/add-flutterlite-widget.md`, `.agents/skills/add-flutterlite-widget/`; agent guidance that still says "grow FlutterLite": `docs/agents/runner-engineer.md:14`, `docs/agents/README.md:10`, `.agents/rules/runner-engineer.md:14`, `.agents/rules/README.md:10`, `docs/skills/write-quest.md:15`; `docs/archive/**` | R4 (code), R0.3 (ADR-001 superseded) |
| **Regex/AST/string-match validation** | No regex grader remains in the code (`DartAST`/`TestAssertion`: 0 hits). Leftovers: `spikes/s1-flutterlite/index.html:100` regex "parser"; track routing by string match `submit/route.ts:48`; preview gate `code.includes('runApp')` `FlutterLitePreview.tsx:19`. Misleading "AST parsing" copy: `app/page.tsx:507`, `app/login/page.tsx:40`, `components/editor/TerminalOutput.tsx:63` ("Analyzing AST..."). `AUDIT_REPORT.md` still describes a regex `DartAST` runner as current                           | R4/R5 (code), R9.1 (copy)            |
| **Hardcoded `CSC311` / `CSC 311`**    | `supabase/migrations/20260927100000_enrollment_checkpoint.sql:72-79` (seeds the class in a migration); `app/page.tsx:402`; `scripts/seed-csc311.ts:16-29` and `scripts/seed-mock-students.ts:55` (seed scripts, allowed). Hardcoded course names: `'Dart Foundations'` default `enrollment_checkpoint.sql:51`, `dashboard/page.tsx:244`, `courses/[id]/page.tsx:59-60`, `components/courses/CourseSidebar.tsx:55-56`; module `'dart-foundations'` `submit/route.ts:48`                                         | R1 (data), R3.7 (code)               |
| **`classes`**                         | table `enrollment_checkpoint.sql:23-41`; used in `courses/page.tsx:21`, `courses/[id]/page.tsx:19`, `leaderboard/page.tsx:38`, `faculty/page.tsx:36`, `actions/enrollment.ts:12`, `api/faculty/create-class/route.ts:54,73`, `scripts/seed-csc311.ts:20`                                                                                                                                                                                                                                                       | R1 (→ `courses`), R3.7 (drop)        |
| **One-enrollment UNIQUE**             | `enrollment_checkpoint.sql:55` `UNIQUE (user_id)`; relied on by `actions/enrollment.ts:35` `onConflict:"user_id"`, `.maybeSingle()` in `dashboard/page.tsx:118`, `courses/page.tsx:34`, `leaderboard/page.tsx:40`                                                                                                                                                                                                                                                                                              | R1                                   |
| **Missing-username banner**           | `app/(app)/dashboard/page.tsx:198-210`; cause: `auth/callback/route.ts:66-84` creates profiles without usernames and routes to `/dashboard`                                                                                                                                                                                                                                                                                                                                                                    | R2.4                                 |
| **Demo bypass**                       | Client-only check `process.env.NODE_ENV !== "production"` (`components/auth/AuthCard.tsx:231`); credentials in the client bundle, and they disagree (`demo1234` at `:243` vs `password123` at `:245`); `scripts/seed-mock-students.ts:30`. Related bypass: `x-test-bypass` header in submit (`submit/route.ts:25`)                                                                                                                                                                                             | R2.1                                 |

---

## 5. Other findings

- **Secrets:** `scratch_update.ts:5`, `scratch_update2.ts:5`, `scratch_update3.ts:5` contained a hardcoded **service_role JWT** for project `fpwbsfaprh…`. They're kept out of git (`.gitignore`), but the key must be **rotated** (👤).
- **XSS surface:** quest markdown renders with `rehype-raw` (`WorkspaceLayout.tsx:159`). That's harmless while only seeds write content, but a real risk once teachers author content (R6).
- **Stale guidance that contradicts CLAUDE.md** (to archive or delete in the phase that replaces it):
  - `AUDIT_REPORT.md` (describes the regex runner and claims 0 tsc errors)
  - `docs/02-master-plan.md` and `docs/phases/*` (old plan)
  - `docs/skills/*` and `.agents/**` (Antigravity copies, incl. `add-flutterlite-widget`)
  - `docs/decisions/ADR-001-preview.md`
- **Earlier spikes:**
  - `spikes/s1-flutterlite/` (regex renderer)
  - `spikes/s2-runner/` (dart test container)
  - `scripts/spike-dart-runner/`, `scripts/spike-dart-services/` (`payload.js` is 2 MB of compiled Dart JS and makes up 99% of lint output)
  - `scratch_*.ts/js` (gitignored)
- **`/dev/ui`** is reachable in production and unauthenticated.
- `QuestCompletionModal` streak is hardcoded to `3` (`WorkspaceLayout.tsx:269`); the header always shows "Module 1" (`:212`).

## 6. Baseline checks (before any R0 change)

| Check                    | Result                                                                                                                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`              | ✖ 6177 problems (2513 errors, 3664 warnings). `scripts/spike-dart-services/payload.js` accounts for 2439 errors / 3631 warnings; the remaining ~74 errors are mostly `no-explicit-any` in `WorkspaceLayout.tsx` (20), `FacultyClient.tsx` (19), `CodeEditor.tsx` (4) |
| `pnpm exec tsc --noEmit` | ✖ 12 errors: `app/dev/ui/page.tsx:36`, `QuestMap.tsx:6` (missing `@/types/supabase`), `exec` overloads in `flutter-compiler.ts:15,23` / `test-runner.ts:45,136`, spike scripts, `scratch_test.ts`                                                                    |
| `pnpm test`              | 10 passed, **1 failed**: `__tests__/test-runner.test.ts` "correctly executes a passing test suite" timed out at 20 s (needs a local `dart pub get`; slow/offline-sensitive)                                                                                          |
| Pre-commit hook          | blocks commits on those lint errors; the baseline commit used `--no-verify` once (approved)                                                                                                                                                                          |

Nothing is fixed in R0. These are inputs to R1–R5.
