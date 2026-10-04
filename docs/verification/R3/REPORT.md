# R3 report

Branch `rebuild`, 2026-10-02 → 2026-10-04. Phase R3 = learner experience across several courses (REBUILD-PLAN R3). Test evidence comes from the **local** Supabase stack, plus one check on **dev**: all three R3 migrations are applied there (`07-dev-push.txt`), and the real CSC 311 course was joined by code (`08-dev-csc311-join.txt`, screenshots `31`–`33`).

**Status: PASS** (verifier run 3, 2026-10-04, at `4b39786`). Waiting for your review.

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
| `3c264b3`, `b3b7cbb`, `2d1b3b7`, `c2974f8`                                             | dev push, CSC 311 joined on dev; public profiles opt-in (doc 04); R9 note on private-class XP; screenshots                                    |
| `39a5072`, `a96ba76`, `4b39786`                                                        | evidence reruns; class-sized sign-up limits (app 60/h per IP, dev Supabase 150/5 min); re-verification evidence                               |

## Done (each DoD item → evidence)

| DoD item / task                                                        | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A fresh self-learner enrolls in the public course                      | `e2e/learner.spec.ts` "self-learner enrolls from the catalog, reads a lesson and earns XP": enroll from `/courses` → path (next, due, locked "Opens …") → lesson → Mark as read → exactly one `lesson_read` XP event of 2 → a locked item URL returns HTTP 404. Screenshots `06-*`, `07-*`, `08-*`.                                                                                                                                                                                                 |
| A student joins a class by code and sees both courses on the dashboard | "student joins a private class by code from /courses…" (preview → Join → `?joined=1` → both cards in "Your courses"), plus "legacy 6-character class codes still join". pgTAP `07_learner`: `csc311` joins case-insensitively. Screenshots `04-catalog-join-preview-*`, `18-dashboard-two-courses-*`. **On dev, with the real CSC 311:** `08-dev-csc311-join.txt` (RESULT: PASS), screenshots `31-dev-csc311-join-preview-1440`, `32-dev-csc311-joined-1440`, `33-dev-dashboard-both-courses-1440`. |
| Zero hardcoded course references outside seed/content                  | `04-grep.txt`: no course names, slugs, v1 tables or in-process execution in app/components/lib/store.                                                                                                                                                                                                                                                                                                                                                                                               |
| `/courses` is public (carried from R2)                                 | `lib/auth/gates.ts` (exact path only). Unit test "only the catalog is public". e2e "signed out: /courses lists public courses only; course pages need a login". Screenshot `01-catalog-signed-out-*`.                                                                                                                                                                                                                                                                                               |
| R3.1 Role-aware shell, bell                                            | e2e "shell is role-aware: teachers see Teach, students do not". Screenshots `19-shell-notifications-*`, `25-nav-drawer-360`, `30-teacher-shell-teach-1440`.                                                                                                                                                                                                                                                                                                                                         |
| R3.2 Catalog + join box; private courses never listed                  | Anon RLS (`r3_learner.sql` §1, pgTAP "anon sees only public + published courses", "anon cannot read join codes"). e2e "a wrong class code says so; a non-member gets 404". Screenshots `01`–`04`.                                                                                                                                                                                                                                                                                                   |
| R3.3 Course page (header, path, tabs, live banner)                     | Screenshots `14-course-path-live-*` (done / next / due / locked), `15-course-announcements-*`, `16-course-leaderboard-*`, `17-course-leaderboard-hidden-*`.                                                                                                                                                                                                                                                                                                                                         |
| R3.4 Item pages                                                        | Lesson / quiz / material / quest / practice: screenshots `07`–`13`. Quiz graded on the server against `quiz_secrets`, with no score on a fail: e2e "quiz is graded on the server…". Drafts autosave: e2e "practice workspace saves drafts…".                                                                                                                                                                                                                                                        |
| R3.5 Dashboard incl. empty state                                       | Screenshots `02-dashboard-empty-*`, `18-*`, `27-dashboard-375`.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| R3.6 Leaderboards + `/u/[username]`                                    | `leaderboard()` RPC (public fields only; course boards are members-only and can be hidden). e2e "leaderboard shows public fields; /u/[username] works signed out". Screenshots `20`–`22`. Profiles are opt-in, off by default (`b3b7cbb`): screenshots `34`–`36`.                                                                                                                                                                                                                                   |
| R3.7 v1 removed, then a separate drop migration                        | `3a50856`. Applies on `supabase db reset`. pgTAP "legacy schema and v1 profile columns are dropped (R3)".                                                                                                                                                                                                                                                                                                                                                                                           |

Checks (outputs in this folder):

- `01-tsc.txt`: exit 0.
- `02-lint.txt`: 0 errors. The 89 warnings are all generated JS in `spikes/r0-compile/frame/`.
- `03-unit.txt`: 8 files, 46 tests passed.
- `05-e2e.txt`: 35 passed, 0 failed. The 17 skipped are the opt-in screenshot specs.
- `06-pgtap.txt`: 7 files, 207 tests, PASS on a fresh `supabase db reset`; still PASS after e2e.
- `07-dev-push.txt`: all three R3 migrations applied on dev. `08-dev-csc311-join.txt`: real CSC 311 joined on dev. `09-dev-auth-limits.txt`: dev auth limits and the join code.
- 1440 / 360 / 375 px screenshots, plus the teacher shell, the dev check (`31`–`33`) and the profile opt-in states (`34`–`36`).

Negative checks (the forbidden thing fails):

- Anon can't read items, modules, enrollments, profiles or join codes, and can't call `complete_item` or `course_outline`.
- Non-members get no outline, item counts or leaderboard for a private course.
- A hidden course leaderboard is refused to students.
- Owners earn no XP in their own course, and item XP above 150 is rejected.
- A stranger sees no material files. A member can't see an unreleased module's file.
- A private course and a locked item answer HTTP 404.
- A wrong quiz earns no XP; passing again earns nothing extra.

## Not done / blocked (why, and what the human needs to do)

Resolved since the last version of this report:

- **Dev push:** done (`3c264b3`, `07-dev-push.txt`). The `legacy` schema was dumped locally (gitignored) before the drop.
- **CSC 311 on dev:** joined by code, both courses on the dashboard (`08-dev-csc311-join.txt`, screenshots `31`–`33`).
- **CSC311 join code:** rotated after the dev check; it is now a random 8-character code with 0 enrollments (`09-dev-auth-limits.txt`; the code itself is not in git). Screenshot `31` still shows the old code.
- **Public profiles:** opt-in, off by default (`b3b7cbb`; migration on dev).
- **Private-class XP on the global board:** kept for now; revisit in R9 (09 launch checklist, `2d1b3b7`).
- **Class sign-ups from one network:** app limit raised from 5 to 60 sign-ups per hour per IP; dev Supabase `sign_in_sign_ups` from 30 to 150 per 5 min. `token_verifications` stays at 30 (doc 07). See `a96ba76`, `09-dev-auth-limits.txt`.

Still open:

| Item                                                                       | Why                                                                                                                                                                                                                                   | 👤 What you do                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R2 human items: Gmail SMTP real inbox, Google sign-up on dev, GitHub OAuth | Unchanged                                                                                                                                                                                                                             | Nothing now: tracked in the 09 launch checklist (required before the pilot).                                                                                                                                                                                                                                                                                                   |
| Dev auth settings differ from `supabase/config.toml`                       | `supabase config diff` shows dev still has email confirmations off, OTP expiry 3600 s, secure password change off, min password length 6, manual linking off, and TOTP MFA and Twilio SMS on. Doc 09 step 4 lists the intended values | Decide whether I apply them on dev (one targeted push, like the rate limit) or they wait for the SMTP setup.                                                                                                                                                                                                                                                                   |
| Verifier low findings (run 3)                                              | Not DoD items                                                                                                                                                                                                                         | None. Carried as follow-ups: the dashboard ignores query errors, and some screens lack `loading.tsx`/`error.tsx` (fix in R4's UI work); the `public_profiles` "my student" branch ignores enrollment status (next migration); the dev-check script isn't in the repo (only logs and screenshots); `x-forwarded-for` keying is only safe on Vercel; `server-only` guard (R9.2). |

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

Run 3 (2026-10-04, at `4b39786`), after the dev push, the CSC 311 dev check and the opt-in change:

> VERDICT R3: PASS
>
> Every R3 DoD item has evidence, and I re-ran the checks myself on branch `rebuild` at 4b39786 with a clean tree:
>
> - `pnpm exec tsc --noEmit`: exit 0.
> - `pnpm lint`: 0 errors, 89 warnings, all in `spikes/r0-compile/frame/{flutter,frame,require}.js`.
> - `pnpm test`: 8 files, 46 tests passed.
> - `supabase db reset` then `supabase test db`: every migration applied on a fresh local DB; 7 files, 207 tests, PASS. I ran `supabase test db` again after the e2e run and it still passed.
> - Playwright (`PW_CHANNEL=chrome`, specs: `learner`, `auth-login`, `auth-onboarding`, `auth-signup`, `settings-account`; I skipped the screenshot specs so the evidence files weren't overwritten): 35 passed, exit 0.
> - `supabase migration list --linked` (read-only): all 11 migrations are on dev, including `20261002184250_r3_learner`, `20261002191410_r3_drop_legacy` and `20261002232811_r3_public_profile_optin`.
>
> | DoD item                                                                 | PASS/FAIL | Evidence (file:line, command output, screenshot)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
> | ------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | A fresh self-learner enrolls in the public course                        | PASS      | `e2e/learner.spec.ts:51` passed in my run: enroll from `/courses`, then lesson, then exactly one `lesson_read` XP event of 2, and a locked item URL returns 404. Code: `app/actions/courses.ts:42-77` (`enroll_public` RPC). Screenshots `06-course-preview-enrolled-1440.png`, `07-*` and `08-*` match their names.                                                                                                                                                                                                                                          |
> | A student joins CSC 311 by code and sees both courses on the dashboard   | PASS      | On dev: `docs/verification/R3/08-dev-csc311-join.txt` ("RESULT: PASS", 2 enrollments). Screenshot `31-dev-csc311-join-preview-1440.png` shows "You're about to join Mobile Application Programming" with code CSC311. `32-dev-csc311-joined-1440.png` shows the CSC 311 course page with the "You're in" banner. `33-dev-dashboard-both-courses-1440.png` shows both courses under Your courses. Local repeat: `e2e/learner.spec.ts:98` passed. Join goes only through the `join_course_by_code` RPC (`app/actions/courses.ts:33`; `r3_learner.sql:277-326`). |
> | Grep shows zero hardcoded course references outside seed/content         | PASS      | My own `git grep` for CSC 311, csc311, Foundations, Mobile Application, FlutterLite and Track A/B, outside docs/migrations/scripts/tests/e2e/_v1-archive, found nothing in `app`, `lib`, `components` or `store`. The only hit is the generic phrase "mobile application programming" in the `app/about/page.tsx:9` meta description. No hardcoded UUIDs in app code. Also see `04-grep.txt`.                                                                                                                                                                 |
> | Carried from R2: `/courses` (catalog) is a public route                  | PASS      | `lib/auth/gates.ts:30-38` (exact path only; `/courses/[slug]` stays gated). `app/(public)/courses/page.tsx:36-43` filters to public + published. Anon RLS: `r3_learner.sql:12-16`. `e2e/learner.spec.ts:31` passed. Screenshot `01-catalog-signed-out-1440.png` shows Log in / Sign up and one public course.                                                                                                                                                                                                                                                 |
> | R3.1 Role-aware shell + bell                                             | PASS      | `lib/shell.ts:68` (role). `app/(app)/teach/page.tsx:20-25` re-checks on the server. `e2e/learner.spec.ts:330` passed. Screenshots `30-teacher-shell-teach-1440.png` (Teach link) and `19-shell-notifications-1440.png` (bell popover).                                                                                                                                                                                                                                                                                                                        |
> | R3.2 Catalog + join box (preview, confirm, join); private never listed   | PASS      | `components/courses/JoinCodeBox.tsx:50` (`preview_course_by_code`), `:65-70` (join). pgTAP `03_courses` "stranger lists only the public published course" and `07_learner` "anon sees only public + published courses". `e2e/learner.spec.ts:126,312` passed. Screenshots `03-*` and `04-*`.                                                                                                                                                                                                                                                                  |
> | R3.3 Course page (header, path done/next/locked/due, tabs, live banner)  | PASS      | `app/(app)/courses/[slug]/page.tsx:113-187,196-224`. `layout.tsx` gives a real 404. Screenshot `14-course-path-live-1440.png` shows next, due, locked ("Opens Nov 2") and the Live now banner; `15-*` and `16-*` show the tabs. The "done" state has no screenshot; it is covered only by `__tests__/course-path.test.ts:35,85`.                                                                                                                                                                                                                              |
> | R3.4 Item pages (lesson, material PDF, practice, quest, quiz)            | PASS      | `app/(workspace)/courses/[slug]/items/[itemId]/page.tsx:55-71` (workspace), `:95-110` (lesson), `:162-205` (PDF via signed URL in an iframe), `:120-143` (quiz). Quiz is graded on the server against `quiz_secrets` (`app/actions/items.ts:107-124`), and a fail reveals no score. Run/Submit are disabled; nothing executes. `e2e/learner.spec.ts:142,191` passed. Screenshots `07`-`13` match their names (`09` shows "Not passed yet" with no score; `11` shows the PDF rendered).                                                                        |
> | R3.5 Dashboard incl. empty state                                         | PASS      | `app/(app)/dashboard/page.tsx:211-247` (empty state: Browse courses, Enter class code, Open the sandbox), `:123-128` (due soon), `:150-164` (live banner). Screenshots `02-dashboard-empty-360.png` and `18-dashboard-two-courses-1440.png`.                                                                                                                                                                                                                                                                                                                  |
> | R3.6 Leaderboards (global + course), public fields only; `/u/[username]` | PASS      | `20261002232811_r3_public_profile_optin.sql:15-144` (opt-in view and leaderboard RPC). `app/(public)/u/[username]/page.tsx:34-50`. `e2e/learner.spec.ts:235,262` passed. pgTAP `07_learner` opt-in block. Screenshots `20`-`22` and `34`-`36`.                                                                                                                                                                                                                                                                                                                |
> | R3.7 v1 usage removed, then a separate drop migration                    | PASS      | `supabase/migrations/20261002191410_r3_drop_legacy.sql`. Applied locally on reset and on dev (migration list). Local backups `backup-legacy-*.sql` exist and are gitignored.                                                                                                                                                                                                                                                                                                                                                                                  |
>
> Known failure patterns: none found.
>
> - Fake execution: no `child_process`, spawn, `flutter build` or regex validation in `app`/`lib`/`components`/`store`.
> - Secrets: `quest_secrets` and `quiz_secrets` are read only by the admin client inside `'use server'` files (`app/actions/items.ts:107`).
> - Onboarding: both the (app) and (workspace) layouts call `requireOnboardedUser` (`lib/auth/require-user.ts:9-33`), and the server actions re-check `onboarded_at`.
> - Private 404: enforced by layouts plus RLS.
> - XP: awarded only through `complete_item`, which is service-role only and capped (`r3_learner.sql:208-266`).
>
> Findings outside the DoD
>
> - **medium**, `docs/verification/R3/REPORT.md`: the report is stale and contradicts the evidence. It still says "Status: not passed yet". Under "Not done" it lists the dev push, the CSC311 code rotation and profile opt-in, all of which are now done. It never cites `07-`/`08-`/`09-*.txt` or screenshots `31`-`36`, and it quotes 34 e2e / 189 pgTAP where the current numbers are 35 / 207. It needs rewriting before the human reviews it.
> - **low**, `docs/verification/R3/08-dev-csc311-join.txt`: the script that produced the dev join run (user `r3check_*`) is not in the repo, so the dev evidence can't be reproduced. Only the log and screenshots remain.
> - **low**, `app/(app)/dashboard/page.tsx:75-104`: query errors are ignored. A failed enrollments query shows the "Get started" empty state instead of an error state (CLAUDE.md UI rule).
> - **low**, `app/`: there is no `loading.tsx` for `/dashboard`, `/leaderboard`, `/u/[username]` or `/settings`, and no `error.tsx` anywhere. CLAUDE.md requires loading and error states on every screen.
> - **low**, `supabase/migrations/20261002232811_r3_public_profile_optin.sql:31-33`: the "my student" branch of `public_profiles` doesn't filter on enrollment status. A teacher keeps seeing profile fields of removed or left students, even private ones.
> - **low**, `supabase/migrations/20261002232811_r3_public_profile_optin.sql:125-136`: the global boards (both weekly and all-time) still count private-course XP. This is a known deferral to R9, but the sock-puppet risk remains in the meantime.
> - **low**, `lib/supabase/admin.ts:1`: still no `import 'server-only'` guard (deferred to R9.2). All four importers are server-only today.
> - **low**, `lib/auth/rate-limit.ts:23`: rate limits key on the first `x-forwarded-for` value. That is only safe on a host that overwrites the header (Vercel does); `playwright.config.ts:35` relies on spoofing it.
> - **low**, `docs/verification/R3/31-dev-csc311-join-preview-1440.png`: the screenshot shows the old guessable code CSC311. `09-dev-auth-limits.txt` says it has since been rotated, so it is harmless now.

Earlier runs, kept for the record:

Two earlier `verifier` runs. Run 1 (at `2c95acb`) returned **FAIL** for two reasons: there was no R3 evidence of the teacher shell (Teach link), and screenshot 12 showed an unexplained dev "1 Issue" badge. It also listed:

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

1. Run `supabase start`, then `PW_CHANNEL=chrome pnpm exec playwright test` (stop `pnpm dev` first). Expect 35 passed. Then `supabase test db` should show 207 passed.
2. In a private window, open `http://localhost:3100/courses` (or `pnpm dev` against the local stack). You see public courses only, and opening one sends you to log in.
3. Sign in as a student. On `/courses`, enter a wrong code (you get a plain message), then a real class code: you see "You're about to join …", then the course page. Open the dashboard: both courses show, each with "Next up".
4. Open a lesson and click **Mark as read** (+2 XP in the top bar). Take the quiz once wrong (no score shown), then right (+10 XP).
5. As a teacher, the top bar shows **Teach**. As a student, it doesn't.
