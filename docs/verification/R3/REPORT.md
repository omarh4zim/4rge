# R3 report

Branch `rebuild`, 2026-10-02 → 2026-10-03. Phase R3 = learner experience across several courses (REBUILD-PLAN R3). All evidence comes from the **local** Supabase stack. **Neither R3 migration is on dev yet**: the dry run lists exactly `20261002184250_r3_learner.sql` and `20261002191410_r3_drop_legacy.sql`, and pushing them needs your "push".

**Status: not passed yet.** The last verifier run fails one DoD item, because it needs the real CSC 311 course on dev. Everything that doesn't need you is done.

| Commit                                                                                 | Summary                                                                                                                                       |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `07c2679`                                                                              | refactor: typed Supabase clients; v1 faculty / sidebar / navbar / progression removed; shared rank helper                                     |
| `3fdd87f`                                                                              | feat(db): anon catalog, `course_outline`, `course_item_counts`, `leaderboard`, `profile_badges` / `profile_activity`, `complete_item` + pgTAP |
| `f837869`                                                                              | feat(shell): role-aware top bar with real notifications, achievements and live pill; public layout for signed-out pages                       |
| `be6b81e`                                                                              | feat(courses): public `/courses` catalog, join-with-code box, enroll                                                                          |
| `16cc49a`                                                                              | feat(courses): `/courses/[slug]` with path, announcements and course leaderboard                                                              |
| `01df00e`                                                                              | feat(items): lesson / material / quiz / practice / quest pages; in-process runner deleted                                                     |
| `471da8c`                                                                              | feat(dashboard): v2 dashboard                                                                                                                 |
| `7487a0e`                                                                              | feat(social): leaderboards and public `/u/[username]`                                                                                         |
| `13863da`                                                                              | refactor: no hardcoded course references or v1 code paths                                                                                     |
| `3a50856`                                                                              | feat(db): drop `legacy` schema and v1 profile columns                                                                                         |
| `81fa7ea`                                                                              | test(e2e): learner flows; real 404s via segment layouts                                                                                       |
| `34a8584`, `66d34b6`, `d75bba1`, `2c95acb`, `949215e`, `bab91e9`, `bb3f9d6`, `f4f6d46` | security-review and verifier fixes; evidence                                                                                                  |

## Done (each DoD item → evidence)

| DoD item / task                                                        | Evidence                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A fresh self-learner enrolls in the public course                      | `e2e/learner.spec.ts` "self-learner enrolls from the catalog, reads a lesson and earns XP": enroll from `/courses` → path (next, due, locked "Opens …") → lesson → Mark as read → exactly one `lesson_read` XP event of 2 → a locked item URL returns HTTP 404. Screenshots `06-*`, `07-*`, `08-*`.                                                                            |
| A student joins a class by code and sees both courses on the dashboard | "student joins a private class by code from /courses…" (preview → Join → `?joined=1` → both cards in "Your courses"), plus "legacy 6-character class codes still join". pgTAP `07_learner`: `csc311` joins case-insensitively. Screenshots `04-catalog-join-preview-*`, `18-dashboard-two-courses-*`. **Uses a fixture course, not the real CSC 311 on dev (see "Not done").** |
| Zero hardcoded course references outside seed/content                  | `04-grep.txt`: no course names, slugs, v1 tables or in-process execution in app/components/lib/store.                                                                                                                                                                                                                                                                          |
| `/courses` is public (carried from R2)                                 | `lib/auth/gates.ts` (exact path only). Unit test "only the catalog is public". e2e "signed out: /courses lists public courses only; course pages need a login". Screenshot `01-catalog-signed-out-*`.                                                                                                                                                                          |
| R3.1 Role-aware shell, bell                                            | e2e "shell is role-aware: teachers see Teach, students do not". Screenshots `19-shell-notifications-*`, `25-nav-drawer-360`, `30-teacher-shell-teach-1440`.                                                                                                                                                                                                                    |
| R3.2 Catalog + join box; private courses never listed                  | Anon RLS (`r3_learner.sql` §1, pgTAP "anon sees only public + published courses", "anon cannot read join codes"). e2e "a wrong class code says so; a non-member gets 404". Screenshots `01`–`04`.                                                                                                                                                                              |
| R3.3 Course page (header, path, tabs, live banner)                     | Screenshots `14-course-path-live-*` (done / next / due / locked), `15-course-announcements-*`, `16-course-leaderboard-*`, `17-course-leaderboard-hidden-*`.                                                                                                                                                                                                                    |
| R3.4 Item pages                                                        | Lesson / quiz / material / quest / practice: screenshots `07`–`13`. Quiz graded on the server against `quiz_secrets`, with no score on a fail: e2e "quiz is graded on the server…". Drafts autosave: e2e "practice workspace saves drafts…".                                                                                                                                   |
| R3.5 Dashboard incl. empty state                                       | Screenshots `02-dashboard-empty-*`, `18-*`, `27-dashboard-375`.                                                                                                                                                                                                                                                                                                                |
| R3.6 Leaderboards + `/u/[username]`                                    | `leaderboard()` RPC (public fields only; course boards are members-only and can be hidden). e2e "leaderboard shows public fields; /u/[username] works signed out". Screenshots `20`–`22`.                                                                                                                                                                                      |
| R3.7 v1 removed, then a separate drop migration                        | `3a50856`. Applies on `supabase db reset`. pgTAP "legacy schema and v1 profile columns are dropped (R3)".                                                                                                                                                                                                                                                                      |

Checks (outputs in this folder):

- `01-tsc.txt`: exit 0.
- `02-lint.txt`: 0 errors. The 89 warnings are all generated JS in `spikes/r0-compile/frame/`.
- `03-unit.txt`: 8 files, 46 tests passed.
- `05-e2e.txt`: 34 passed. The 17 skipped are the opt-in screenshot specs.
- `06-pgtap.txt`: 189 tests, PASS, run straight after e2e.
- 54 screenshots: 1440 / 360 / 375 px, plus the teacher shell.

Negative checks (the forbidden thing fails):

- Anon can't read items, modules, enrollments, profiles or join codes, and can't call `complete_item` or `course_outline`.
- Non-members get no outline, item counts or leaderboard for a private course.
- A hidden course leaderboard is refused to students.
- Owners earn no XP in their own course, and item XP above 150 is rejected.
- A stranger sees no material files. A member can't see an unreleased module's file.
- A private course and a locked item answer HTTP 404.
- A wrong quiz earns no XP; passing again earns nothing extra.

## Not done / blocked (why, and what the human needs to do)

| Item                                                               | Why                                                                                                                                      | 👤 What you do                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DoD "a student joins **CSC 311** by code", against the real course | That course exists only on dev, which doesn't have the R3 migrations yet                                                                 | Say **"push"**. I'll take `supabase db dump --linked --schema legacy` first, because the second migration drops `legacy`. Dev's legacy tables hold only data R1 already copied into v2: 2 classes, 10 quests, 2 teacher invites. Then I'll run join-by-code + dashboard on dev with a `+alias` account and add the screenshot. |
| Rotate the guessable `CSC311` join code on dev                     | It's a data change on dev                                                                                                                | Approve it after the push; I'll call `rotate_join_code` as you.                                                                                                                                                                                                                                                                |
| Public profiles have no opt-in                                     | Doc 04 says "(opt-in)". The v1 `public_profile` flag is dropped. Every onboarded user's profile, XP, streak and daily activity is public | Decide: add an opt-in setting (R9 or now), or change doc 04.                                                                                                                                                                                                                                                                   |
| Private-course XP on the global leaderboard                        | A teacher could make sock-puppet students in their own class (normal XP, capped at 150 per item)                                         | Decide whether the global board counts public-course XP only.                                                                                                                                                                                                                                                                  |
| R2 human items (SMTP real inbox, Google on dev, GitHub OAuth)      | Unchanged                                                                                                                                | Tracked in the 09 launch checklist.                                                                                                                                                                                                                                                                                            |

## Deviations from the plan (what and why)

- **Item pages have their own route group** (`app/(workspace)`), so they get the slim header doc 05 asks for instead of the full nav.
- **Visibility checks are in segment layouts** (`courses/[slug]/layout.tsx`, `items/[itemId]/layout.tsx`, with request-cached loaders). A `notFound()` under a `loading.tsx` answers HTTP 200; the layouts make it a real 404.
- **Lesson and quiz completion are server actions** (`app/actions/items.ts`), not `/api/items/...` routes.
- **Materials and replays are optional path nodes.** They never become "next" and don't count toward progress (doc 04: 0 XP, nothing to complete).
- **Public snippets on `/u/[username]` are left for R4,** because `/s/[slug]` doesn't exist yet. The "XP graph" is the activity heatmap.
- **Security-review changes, beyond the plan:**
  - Item XP is capped at 150.
  - Owners can't earn XP in their own course.
  - `join_course_by_code` doesn't enroll the owner.
  - Course-material reads follow item visibility.
  - Unreleased module descriptions are hidden.
  - Quiz needs membership, and a fail reveals nothing.
  - Profiles are public only once onboarded.

  Docs 06 and 07 are updated.

- **Monaco is uncontrolled** (`initialValue` + remount on Reset). The controlled version dropped a keystroke under load, which the e2e draft test caught. It registers Dart and the theme in `beforeMount`: `useMonaco()` caused the unexplained dev-overlay error the verifier saw.
- **Redirects:** `/faculty` → `/teach`, `/quest/*` → `/courses`, `/profile/*` → `/u/*`.
- **`pnpm content:sync` now exits with a message.** The v1 script targeted tables that no longer exist; the rewrite for the doc 10 format comes after R5. CLAUDE.md says so.
- **Not yet in the code:**
  - `import 'server-only'` on the service-role client (needs a dependency) is in R9.2.
  - Teacher-supplied remote images in markdown wait for the CSP `img-src` pin, also in R9.2.
  - The `award_xp` streak counts any XP (lesson and quiz too), while doc 04 says quest/practice. That's for R5, with real grading.

## Verifier subagent verdict (pasted, unedited)

Two independent `verifier` runs. Run 1 (at `2c95acb`) returned **FAIL** for two reasons: there was no R3 evidence of the teacher shell (Teach link), and screenshot 12 showed an unexplained dev "1 Issue" badge. It also listed:

- Quiz scores were revealed on a fail.
- Nothing tested 6-character codes.
- Not-onboarded accounts could earn XP.
- Popovers overlapped their tooltips.

All of these were fixed in `949215e` and `bab91e9`. Run 2 is pasted below; its last finding (profiles filtered on username, not onboarding) was fixed afterwards in `f4f6d46`.

> VERDICT R3: FAIL
>
> R3 fails on one evidence gap, and the code is not the problem. The DoD names the CSC 311 course, but every test and screenshot uses a stand-in private course ("Mobile Application Programming", CS 101) built from local fixtures. The real CSC 311 course only exists on the dev project, and neither R3 migration has been pushed there. `supabase migration list --linked` shows 20261002184250_r3_learner and 20261002191410_r3_drop_legacy as local-only. To close it: the human approves `supabase db push --linked`, then someone runs the join-by-code and dashboard flow against the real CSC 311 course on dev and saves a screenshot. Every other DoD item and task has evidence.
>
> Commands I ran myself (working tree clean, branch `rebuild` at bb3f9d6):
>
> - `pnpm lint`: 0 errors, 89 warnings. All the warnings are in `spikes/r0-compile/frame/*.js`.
> - `pnpm exec tsc --noEmit`: clean.
> - `pnpm test`: 8 files, 46 tests passed.
> - `supabase db reset` then `supabase test db`: all migrations applied on a fresh local DB; 7 files, 188 tests, PASS. I ran it again after the e2e run and it was still PASS.
> - Playwright (`learner`, `auth-*` and `settings-account` specs; I skipped the screenshot specs so they wouldn't overwrite the evidence files): 34 passed, 0 failed, run against the local stack.
> - My own grep of all tracked .ts/.tsx/.js/.sql files outside content, seeds, migrations, tests, docs and e2e: no `CSC 311`, `csc311`, `Foundations` or `FlutterLite` in app, lib, components or store. The only hits are archive scripts and marketing copy (see the findings below). No hardcoded UUIDs or slugs. No v1 table names or `legacy.` references.
>
> | DoD item                                                               | PASS/FAIL    | Evidence (file:line, command output, screenshot)                                                                                                                                                                                                                                                                                                                                                         |
> | ---------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | A fresh self-learner enrolls in the public course                      | PASS         | `e2e/learner.spec.ts:49` passed in my run: enroll from `/courses`, progress 0, read a lesson, and exactly one `lesson_read` XP event of 2. Screenshots 04 and 05. The course is a local fixture, not the migrated dev course.                                                                                                                                                                            |
> | A student joins CSC 311 by code and sees both courses on the dashboard | FAIL         | The flow works with a stand-in course: `e2e/learner.spec.ts:96` passed, and screenshots 04-catalog-join-preview and 18-dashboard-two-courses show it. Nothing exercises the real CSC 311 course or its code; see the summary above.                                                                                                                                                                      |
> | Grep shows zero hardcoded course references outside seed/content files | PASS         | `docs/verification/R3/04-grep.txt` plus my own wider grep. One caveat: there is no `/content` folder, and `scripts/content-sync.ts` is a stub that exits 1 (deferred to after R5).                                                                                                                                                                                                                       |
> | Carried from R2: `/courses` is public                                  | PASS         | `lib/auth/gates.ts:31-38`, `app/(public)/courses/page.tsx:36-43` (filters public and published), `e2e/learner.spec.ts:29` (signed out: the private course is absent and `/courses/[slug]` redirects to login). Screenshot 01-catalog-signed-out.                                                                                                                                                         |
> | R3.1 Role-aware shell and bell                                         | PASS         | `e2e/learner.spec.ts:278` (Teach only for teachers). `app/(app)/teach/page.tsx:15-24` re-checks on the server. Screenshots 19-shell-notifications and 30-teacher-shell-teach.                                                                                                                                                                                                                            |
> | R3.2 Catalog and join with code (preview, then confirm)                | PASS         | `components/courses/JoinCodeBox.tsx:50` (`preview_course_by_code`), `app/actions/courses.ts:17-38` (`join_course_by_code` RPC only), `e2e/learner.spec.ts:124` (wrong code; non-member gets HTTP 404) and `:260` (legacy 6-character codes).                                                                                                                                                             |
> | R3.3 Course page                                                       | PASS         | `app/(app)/courses/[slug]/page.tsx:21-22,121-138,172-183`. `layout.tsx` returns a real 404. Screenshots 14 (path shows next, due and locked, plus the live banner), 15 and 16.                                                                                                                                                                                                                           |
> | R3.4 Item pages                                                        | PASS         | `app/(workspace)/courses/[slug]/items/[itemId]/page.tsx` covers lesson, material (signed URL in an iframe, 161-205), quiz and workspace. Quiz grading happens on the server, with answers from `quiz_secrets` via the service role (`app/actions/items.ts:107-124`); a failed attempt reveals no score. Run and Submit are disabled; nothing executes. `e2e/learner.spec.ts:140,189`. Screenshots 07-13. |
> | R3.5 Dashboard                                                         | PASS         | Screenshot 02-dashboard-empty-360 shows Browse, Enter class code and Open the sandbox. Screenshot 18 shows next item, due soon, live banner, stats and achievements.                                                                                                                                                                                                                                     |
> | R3.6 Leaderboards and `/u/[username]`                                  | PASS         | `supabase/migrations/20261002184250_r3_learner.sql:82-176` (public fields only; hidden or non-member course boards are refused). `e2e/learner.spec.ts:233` (no email shown; works signed out; unknown user gets 404). Screenshots 20-22.                                                                                                                                                                 |
> | R3.7 v1 usage removed; separate drop migration                         | PASS (local) | `supabase/migrations/20261002191410_r3_drop_legacy.sql` applies cleanly on reset. Not yet applied on dev.                                                                                                                                                                                                                                                                                                |
>
> Known failure patterns:
>
> - Fake grading or preview: none found. `components/items/ItemWorkspace.tsx` has no runner, and there is no `child_process`, spawn or compile route.
> - Secrets reachable from the client: none. Quest data comes only from `quests` (`visible_checks`); `quest_secrets` and `quiz_secrets` are read only through the admin client.
> - Private courses visible to non-members: none. Access is enforced by RLS plus a 404 in the layout, and pgTAP `07_learner` covers it.
> - Paths around onboarding: none. `lib/auth/require-user.ts` is used by both the (app) and (workspace) layouts, and the server actions re-check `onboarded_at`.
> - XP: awarded only through `complete_item`, which is service-role only. Owners are excluded and XP is capped at 150 (`r3_learner.sql:207-265,271-272`).
>
> Findings outside the DoD:
>
> - **medium**, `supabase migration list --linked`: neither R3 migration is on dev. That includes the destructive legacy drop, which its header says needs a `supabase db dump` taken first. Dev is currently behind the code.
> - **low**, `supabase/migrations/20261002184250_r3_learner.sql:20-23`: `public_profiles` filters on `username is not null`, not `onboarded_at`, while `docs/07-security.md:12` says "onboarded users". `profile_activity` (lines 190-201) reads `profiles` directly, so it bypasses even that filter.
> - **low**, `app/actions/items.ts:118-121`: a passing quiz result returns per-question right/wrong marks. With a 70% pass mark, that tells the student which answers were wrong after a pass.
> - **low**, `lib/supabase/admin.ts:1`: no `import 'server-only'` guard on the service-role client. Today it is only imported by server files.
> - **low**, `scripts/_v1-archive/seed-csc311.ts:20-23` and `scripts/_v1-archive/seed-mock-students.ts:56`: v1 scripts with hardcoded CSC 311 / `classes` references are still tracked. They are seed scripts, so this is allowed, but they target tables that no longer exist.
> - **low**, `scripts/content-sync.ts:10-13`: `pnpm content:sync` is a stub that exits 1, so the command listed in CLAUDE.md does nothing until it is rewritten.
> - **low**, screenshot `02-dashboard-empty-360.png`: the Next.js dev badge covers the "Enter class code" heading. This only happens in dev, but it hides UI in the evidence.

After run 2: profiles are public only once onboarded, including `profile_activity` (`f4f6d46`, pgTAP 189). Showing per-question marks after a pass is intentional: the student has already passed and earned the XP. The other lows are deferrals already listed above.

## How to check it yourself

1. Run `supabase start`, then `PW_CHANNEL=chrome pnpm exec playwright test` (stop `pnpm dev` first). Expect 34 passed. Then `supabase test db` should show 189 passed.
2. In a private window, open `http://localhost:3100/courses` (or `pnpm dev` against the local stack). You see public courses only, and opening one sends you to log in.
3. Sign in as a student. On `/courses`, enter a wrong code (you get a plain message), then a real class code: you see "You're about to join …", then the course page. Open the dashboard: both courses show, each with "Next up".
4. Open a lesson and click **Mark as read** (+2 XP in the top bar). Take the quiz once wrong (no score shown), then right (+10 XP).
5. As a teacher, the top bar shows **Teach**. As a student, it doesn't.
