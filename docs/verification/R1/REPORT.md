# R1 report

Branch `rebuild`, 2026-09-29. Phase R1 = database v2 + v1 data migration, live on the dev project.

| Commit    | Summary                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------- |
| `bc9f07f` | docs: pin wording (8f0ff6e + Flutter 3.47.5), compile hosting deferred to R4 (pre-R1 docs edit) |
| `f5bf0a6` | `supabase init`, 9 v1 migrations archived, v1 baseline = dev's real schema                      |
| `d3d4e1d` | v1 objects moved to a closed `legacy` schema                                                    |
| `3822992` | v2 schema (profiles altered in place); doc 06 updated                                           |
| `d5de357` | v2 grants, RLS helpers, policies                                                                |
| `b2943ba` | v2 RPCs                                                                                         |
| `d2b7263` | storage buckets + policies                                                                      |
| `12b8b2e` | pgTAP suite                                                                                     |
| `6ec0aaa` | v1→v2 data script + local fixture                                                               |
| `58448c5` | regenerated types                                                                               |
| `02d7009` | STATUS.md while paused (superseded by this report)                                              |
| `cddc4a7` | `.gitignore`: `backup-*.sql`                                                                    |
| `68a12dd` | fix: dev's `auth.users` signup trigger (first dev push failed and rolled back)                  |
| `c0bee9d` | fix: data script as one plain-SQL DO block with a rollback-proof dry run                        |
| `3acfa73` | fix: first verifier's findings                                                                  |
| `4f4a2ee` | tests for those findings + policies without coverage                                            |
| (this)    | report, evidence, changelog                                                                     |

## Done (each DoD item → evidence)

| DoD item                                      | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migration applies cleanly on a fresh local DB | `01-db-reset-and-tests.txt`: `supabase db reset` applies all 7 migrations, ending "Finished supabase db reset". The verifier also applied them to a throwaway database.                                                                                                                                                                                                                                                         |
| `supabase test db` green                      | `01-db-reset-and-tests.txt`: `Files=5, Tests=117 … Result: PASS`. The tests fail when holes are reopened: `05-negative-mutation-check.md` (XP, enrollment), `06-mutation-removal-bypass.txt` (removed → left → rejoin: tests 17–18 fail, status `active`), plus the verifier's own quest_secrets mutation.                                                                                                                      |
| Row-count report matches                      | `04-dev-data-migration.md`: the dev dry run's before/after table, and the commit-run read-back equal to it (3 courses, 8 modules, 20 items, 10 quests, 10 secrets; legacy unchanged). The verifier re-queried dev independently and got the same.                                                                                                                                                                               |
| R1.2 RLS holes from R0 closed                 | Self-granted XP: `01_xp.test.sql`. Self-set admin / public course: `02_profiles.test.sql`. Readable emails: `02` (no `email` column; own-row profiles; anon denied). Readable quest tests: `03_courses.test.sql` (secrets denied, even to the author; `legacy` closed). Joining without a code: `04_enrollment.test.sql`. Live on dev: `04-dev-data-migration.md` §3 (anon 401/42501) and `07-dev-fixes-live.md` (helpers 404). |
| R1.4 types                                    | `lib/supabase/types.ts` regenerated after the fix migration. The verifier diffed it against a fresh `gen types`: 0 lines.                                                                                                                                                                                                                                                                                                       |

Static checks (`02-static-checks.txt`, `03-unit-test-reruns.txt`):

- **lint:** `✖ 6264 problems (2511 errors, 3753 warnings)`, 2 errors fewer than R0. No R1 file adds any.
- **tsc:** 11 errors, the same with and without R1, all in pre-R1 files.
- **Vitest:** one run had 1 failure; 3 reruns and the verifier's run all passed 11/11. The failing test wasn't identified; R0 saw the same flake, a 20 s timeout in `test-runner.test.ts`.

## Not done / blocked

- 👤 **Rotate the CSC 311 join code before real use.** Dev's `csc311` is published with the 6-char code `CSC311`, kept for continuity per doc 06. Both verifiers flagged it as guessable. Rotating needs the owner's session (`rotate_join_code`), which R6's Students tab provides. Or unpublish the course until then.
- **Join-code rate limit exists only in the API layer.** `join_course_by_code` / `preview_course_by_code` can be called directly through PostgREST, so doc 06's "10 tries/hour/user" doesn't hold yet. That's R2/R3 work: either a DB-side attempt counter or revoking direct RPC access and going through `/api/join`.
- **Verifier low findings left open:**
  - `xp_events.item_id` / `course_items.quest_id` FKs have no `on delete` action, so deleting a course with XP history fails. Decide in R6, when teachers can delete.
  - `progress_update_own` doesn't re-check `can_view_item`, so a student who left can still edit drafts on items they can no longer see. Low impact.
- **Flaky unit test:** unidentified (see above).
- **Pre-R1 violations still present, scheduled for R3/R4:** `FlutterLitePreview.tsx`, and hardcoded CSC311 in `app/page.tsx` and `components/layout/WorkspaceLayout.tsx`.

## Deviations from the plan

1. **v1 moved to a `legacy` schema** instead of living "alongside" v1 in `public`, because v1 already used the v2 names. You chose this.
2. **Archive + baseline.** The 9 v1 files couldn't build a DB, and dev had been edited by hand, so history now starts at a baseline taken from dev's own schema. You chose this.
   - Dev's history had 5 unknown versions (`20260927100610…174825`), not the 9 files. Those were marked reverted.
   - The baseline was then patched with dev's `auth.users` trigger, which the public-only dump missed and which made the first push fail (rolled back, nothing changed).
3. **The data script runs through `supabase db query --linked`, not psql.** No DB password was available. It's one `DO` block, and the dry run raises the report as an error, so it can never write.
4. **Doc 06 changes, all made in the commits that implement them:**
   - `public_profiles` is a definer view: an invoker view over own-row RLS would show each user only themselves;
   - `quest_secrets.solution_code` is nullable: v1 has no solutions;
   - helpers live in `private`;
   - only teachers and admins create courses, and join codes come only from `rotate_join_code`;
   - course writes are owner-only, including for admins;
   - an item can only use its owner's quests;
   - `onboarded_at` requires a username;
   - leaving is only allowed from `active`;
   - the account-type guard.
5. **Data-script mapping choices:**
   - v1 `role='admin'` → `account_type='teacher'`. Doc 06 says everyone other than `teacher` → `student`; nothing on dev had that role.
   - CSC 311's owner falls back to the admin profile, standing in for the "demo teacher" in doc 06.
   - The second v1 class (`Test 101`) became a private **draft** course owned by its teacher.
6. **Both dev profiles have `is_admin = true`.** Asked about it, you answered "yes", which I read as confirming you set both. If that's not what you meant, run `update public.profiles set is_admin = false where id <> '07cb8239-954f-46ec-ad39-6fc4234ff759';`.
7. **No screenshots.** R1 has no screens and its DoD asks for none; evidence is command output (`01`–`07`).
8. **Verifier run as a general-purpose agent** with `.claude/agents/verifier.md` word for word plus "R1", as in R0.
9. **Local stack started without studio, edge-runtime, logflare, vector, imgproxy, supavisor and mailpit.** The link is slow; mailpit is needed in R2.

## Verifier subagent verdict (pasted, unedited)

### First run: FAIL

After this run, the six fixes landed in `3acfa73` / `4f4a2ee` and went live on dev after your "push" (`07-dev-fixes-live.md`).

```
VERDICT R1: FAIL

All three DoD items pass on evidence I produced myself. The verdict is FAIL because of one confirmed hole in R1.2: a student the teacher removed can re-enroll in the private course without the teacher's consent. The pgTAP test "a removed student cannot rejoin by code" (04_enrollment.test.sql) passes anyway, because it never tries the two-step path.

| DoD item / task | PASS/FAIL | Evidence (file:line, command output, screenshot) |
|---|---|---|
| DoD: `supabase test db` green | PASS | I ran it: `Files=4, Tests=68 … Result: PASS`. It matches docs/verification/R1/01-db-reset-and-tests.txt. docs/verification/R1/05-negative-mutation-check.md shows the tests fail when the XP and enrollment holes are reopened, so they aren't vacuous. |
| DoD: migration applies cleanly on a fresh local DB | PASS | I didn't `db reset` the shared local DB. Instead I made a throwaway `r1verify` database (Supabase base schemas only, no public or legacy) and applied all 6 files in `supabase/migrations/` with `ON_ERROR_STOP=1`. Every file exited 0. The resulting public and legacy schema dump matches the running local DB except for the default-ACL lines my harness set up. Both buckets exist with the spec's limits (25 MB PDF; 2 MB images). I dropped the database afterwards. |
| DoD: row-count report matches | PASS | docs/verification/R1/04-dev-data-migration.md has the dry-run before/after table. I re-queried dev read-only and got courses 3, modules 8, items 20, quests 10, secrets 10. The slugs, visibility, status and join codes match the dry-run table. `supabase migration list --linked` shows all 6 versions applied both local and remote. |
| R1.1 enums, tables, views, indexes, helpers, RPCs, storage | PASS | supabase/migrations/20260929120200_v2_schema.sql:7-268; 20260929120300_v2_rls.sql:36-117 (helpers); 20260929120400_v2_rpcs.sql; 20260929120500_v2_storage.sql. Every FK and composite index from doc 06 is present (schema.sql:250-268). |
| R1.2 RLS per 06 + required pgTAP cases | FAIL | Removal bypass, confirmed by probe (below). The required cases exist: stranger can't list or read a private course (03_courses:9-13); enrolled student can read it (03:22); secrets are unreadable (03:31-32); teacher B can't see A's roster or submissions (03:47-50); join only for published courses with codes enabled (04:10-12). "Only admin can make public" is covered only on the negative side (02:43-44, 02:51). The positive test (02:56) just publishes a course that is already public. In practice an admin can't flip a private course with a code to public from the client (probe: `permission denied for table courses`), because `join_code` has no UPDATE grant (rls.sql:184-186) and the CHECK requires it to be null. |
| R1.3 data script, counts printed | PASS | supabase/scripts/v1_to_v2_data.sql:199-226; dry run and commit run in 04-dev-data-migration.md; the dev read-back matches. |
| R1.4 regenerate types; keep v1 tables | PASS | `supabase gen types typescript --local`, run through prettier, is identical to lib/supabase/types.ts. The `legacy` schema is kept and closed (probe: anon/authenticated usage = f). |
| Static checks | PASS (no R1 regression) | `tsc --noEmit`: 11 errors, all in files R1 didn't touch. `pnpm lint`: 6264 problems, but ESLint on the R1-changed TS file (types.ts) is clean. `pnpm test`: 11/11 passed in my run. |
| Screenshots | n/a | R1 is DB-only and its DoD asks for no screenshots. docs/verification/R1/REPORT.md doesn't exist yet, so the verify-phase report is still missing. |

Findings outside the DoD

- **high** — supabase/migrations/20260929120300_v2_rls.sql:227-230 together with 20260929120400_v2_rpcs.sql:72-74: a removed student can update their own row from `removed` to `left` (the `enrollments_leave` policy doesn't check the old status), and then `join_course_by_code` reactivates it. I ran this as the student in a rolled-back transaction and the final status was `active`, so a removed non-member regains read access to the private course.
- **medium** — rls.sql:129-131: `onboarded_at` and `username` can be updated directly by the user. As the stranger I set `username=null, onboarded_at=now()` and it succeeded, so "no user without a username" (doc 11 line 3) isn't enforced by the DB. A constraint like `onboarded_at is null or username is not null` would close this path to the app without a username.
- **medium** — rls.sql:183, 190-193: the full-table INSERT grant on `courses` lets any account type, including a student, create a `published` private course with an arbitrary short `join_code`. The probe inserted code `AAAA`, which bypasses the 8-char `generate_join_code` rule.
- **medium** — rls.sql:10,14 then 36-117 and v2_storage.sql:13: per-schema default privileges can't remove the global PUBLIC EXECUTE, so `anon` can execute every helper (I checked with `has_function_privilege`). That includes `module_course_id`, `item_course_id` and `session_course_id`, which are security definer and reveal whether private course, module or item IDs exist.
- **medium** — rls.sql:212-218 with 168-172: a course owner can set `course_items.quest_id` to another teacher's quest. As teacher B I attached A's quest and could then read it, and B's students would be graded against A's secret tests.
- **medium** — dev has `is_admin = true` on both of its profiles (my read-only query returned `admins: 2`). 04-dev-data-migration.md and STATUS.md only mention one admin being set by hand, so the second is undocumented.
- **medium** — Storage policies (v2_storage.sql:29-58) and the policies for snippets, notifications, announcements, live sessions and item_progress have no pgTAP tests, which CLAUDE.md rule 7 requires for new policies.
- **low** — rls.sql:194-197: `courses_update` lets an admin edit any course, not just their own. Doc 06 says write = owner, with admin needed only for public visibility.
- **low** — v1_to_v2_data.sql:73 maps v1 `role='admin'` to teacher; doc 06 step 6 says everyone other than `teacher` becomes student.
- **low** — v1_to_v2_data.sql:98-100: CSC 311 falls back to the admin as owner. Doc 06 step 3 says a demo teacher, and on dev `owned_by_admin = true`.
- **low** — v1_to_v2_data.sql:185-190: v1 XP events with no item and the same reason collapse under `unique nulls not distinct`, so event rows could be lost silently. Dev had 0 events, so nothing was affected.
- **low** — dev's CSC311 course is published with the guessable 6-char code `CSC311` still enabled; doc 06 says to rotate it before real use.
- **low** — v1_to_v2_data.sql:91, 97, 102 hardcode course names and codes. That's acceptable as a data/seed script.
- **low** — Pre-existing and outside R1's scope: `components/editor/FlutterLitePreview.tsx`, plus hardcoded CSC311 in `app/page.tsx` and `components/layout/WorkspaceLayout.tsx`.
- **low** — docs/verification/R1/02-static-checks.txt records 1 failed unit test, and 03-unit-test-reruns.txt shows only 3 passing reruns, so the suite is flaky and nobody identified or explained the failure.
- **low** — docs/verification/R1/REPORT.md is missing, so verify-phase isn't finished.

I changed no files. The throwaway `r1verify` database and the probe files I copied into the container have been removed.
```

### Second run: PASS

This is the final verdict.

```
VERDICT R1: PASS

I ran every DoD check myself, and all three pass. The findings below don't block the DoD. Several of them should be fixed before R2/R3 depends on this schema.

| DoD item | PASS/FAIL | Evidence (file:line, command output, screenshot) |
|---|---|---|
| Migration applies cleanly on a fresh local DB | PASS | I ran `supabase db reset --local`. All 7 migrations applied: `20260929120000_v1_baseline` through `20260929130000_r1_verifier_fixes`. It ended with "Finished supabase db reset on branch rebuild." This matches `docs/verification/R1/01-db-reset-and-tests.txt`. |
| `supabase test db` green | PASS | I ran it after the reset: `Files=5, Tests=117 … Result: PASS`. Non-vacuity check: I granted SELECT on `quest_secrets` plus a `using(true)` policy on local. Tests 11 and 16 in `03_courses.test.sql` then failed ("student cannot read quest_secrets", "even the quest author cannot read secrets…"). After I reverted, the suite passed again. `05-negative-mutation-check.md` and `06-mutation-removal-bypass.txt` record the same kind of check for XP, enrollment and removal. |
| Row-count report matches | PASS | `04-dev-data-migration.md` shows the dry-run after-counts equal the committed counts. I read dev directly (read-only `supabase db query --linked`): courses 3, modules 8, items 20, quests 10, quest_secrets 10, legacy.quests 10, profiles 2. The course rows are `class-bacf6922:private:draft:YVA9YB`, `csc311:private:published:CSC311` and `dart-flutter-foundations:public:published:-`, matching the dry-run table. `supabase migration list --linked` shows all 7 versions matching local and remote. |
| R1.1 enums, tables, views, indexes, helpers, RPCs, storage | PASS | `supabase/migrations/20260929120200_v2_schema.sql:7-268`, `…120300_v2_rls.sql:36-123`, `…120400_v2_rpcs.sql:152-348`, `…120500_v2_storage.sql:6-58`. Helpers were moved to the non-exposed `private` schema in `…130000_r1_verifier_fixes.sql:21-96`. `config.toml:13` exposes only public and graphql_public. |
| R1.2 stranger can't read or list a private course; enrolled student can | PASS | `supabase/tests/03_courses.test.sql:10,12,14,23`. Policy: `…120300_v2_rls.sql:188-189` using `can_view_course` (`:61-77`). |
| R1.2 student can't read quest_secrets / quiz_secrets | PASS | `03_courses.test.sql:29,30,33` (the author is denied too). No grants and no policies on those tables (`…120300_v2_rls.sql:180`). |
| R1.2 teacher A can't read teacher B's roster or submissions | PASS | `03_courses.test.sql:48,49`, with a positive owner check for the roster at `:37`. |
| R1.2 only admin can make a course public | PASS | `02_profiles.test.sql:61` (teacher denied) and `:74` (admin allowed), plus the insert case. Policy: `…130000_r1_verifier_fixes.sql:115-119`, and `:107-113` for insert. |
| R1.2 `join_course_by_code` only for published courses with codes enabled | PASS | `04_enrollment.test.sql:11-13,17`. RPC: `…120400_v2_rpcs.sql:202-209`. |
| R1.3 data script (public course, private CSC 311, mappings, counts before/after) | PASS | `supabase/scripts/v1_to_v2_data.sql:50-226`. It is dry-run by default, refuses to run twice, and prints before/after counts. The dev run is recorded in `04-dev-data-migration.md`, including the human's "go". |
| R1.4 regenerate types | PASS | I ran `supabase gen types typescript --local` and formatted it with prettier `--single-quote`. The diff against `lib/supabase/types.ts` is 0 lines, so the file matches the current schema, verifier fixes included. `tsc` shows 11 errors, all in files that predate R1: `scripts/spike-*`, `lib/runner/*`, `components/courses/QuestMap.tsx`, `app/dev/ui/page.tsx`. |

**Findings outside the DoD**

- **Medium**, `supabase/migrations/20260929120400_v2_rpcs.sql:189,341-344`: any signed-in user can call `join_course_by_code` and `preview_course_by_code` straight through PostgREST. The doc's "10 tries/hour/user" limit lives only in the Next.js API layer, so it can be bypassed. There is no limit in the DB.
- **Medium**, dev DB and `v1_to_v2_data.sql:101-102`: the live, published private course `csc311` still has the 6-character join code `CSC311`. It is the course code itself and trivially guessable, which combines badly with the missing rate limit. Doc 06 says to rotate it before real use.
- **Medium**, dev DB (read-only query): `select count(*) from profiles where is_admin` returns 2, but dev has only 2 profiles. STATUS.md said only the single admin profile should get `is_admin`. The second account (probably the "Test 101" teacher) appears to be an admin, and I found nothing recording that as intended.
- **Low**, `…120200_v2_schema.sql:170` (`xp_events.item_id`) and `:124` (`course_items.quest_id`): these FKs have no `on delete` action. Deleting a course whose items have XP events will fail instead of cascading.
- **Low**, `…120300_v2_rls.sql:247-248`: `progress_update_own` doesn't re-check `can_view_item`. A removed or left student can still update drafts and hint counts on items they can no longer see.
- **Low**, `v1_to_v2_data.sql:73`: v1 role `admin` is mapped to `account_type='teacher'`, but doc 06 §Migration step 6 maps only `teacher`. It is a small, undocumented deviation.
- **Low**, `docs/verification/R1/STATUS.md`: stale. It still says nothing has run against dev and 6 migrations / 68 tests, while `04`/`07` show dev was pushed and migrated and the suite is now 117 tests. `REPORT.md` doesn't exist yet, although the header of `…130000_r1_verifier_fixes.sql:1` references it.
- **Low**, `docs/verification/R1/02-static-checks.txt`: one Vitest run had 1 failure, and three reruns (`03-unit-test-reruns.txt`) plus my own run pass 11/11. That points to a flaky unit test that hasn't been identified.
- **Low**, repo-wide: `pnpm lint` fails with 6264 problems (2511 errors). This predates R1, but no phase gate enforces it.
- **Low (R0-known, later phase)**: `components/editor/FlutterLitePreview.tsx` and the CSC 311 references in `components/layout/WorkspaceLayout.tsx` still exist, which breaks non-negotiables 1 and 2. They are scheduled for removal in R3/R4 but still present.

**Not verified:** I also tried to reproduce the "only admin can make public" policy mutation on the local DB. The permission classifier denied it, so the only mutation I ran myself is the quest_secrets one above.
```

## How to check it yourself

1. Read the before/after table in `docs/verification/R1/04-dev-data-migration.md`. Then open Supabase → Table Editor on dev: `courses` should have 3 rows, and `legacy` holds your untouched v1 data.
2. Run `supabase db reset && supabase test db` and expect `Tests=117 … Result: PASS`.
3. Pick any R0 hole and check it's closed: `docs/verification/R1/06-mutation-removal-bypass.txt` shows the removal bypass failing the tests when the old policy is put back.
4. In Supabase → Authentication → Users and Table Editor → `profiles`, check that `is_admin` is set only where you want it (see deviation 6).
5. Before any real students join CSC 311: rotate its join code, or set it back to draft.
