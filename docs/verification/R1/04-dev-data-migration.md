# R1.3 data script on the dev project (2026-09-29)

Script: `supabase/scripts/v1_to_v2_data.sql` at commit `c0bee9d`. It ran through `supabase db query --linked -f <rendered file>`. The rendered file differs from the committed script only in `v_admin := '07cb8239-954f-46ec-ad39-6fc4234ff759'` and `v_commit := false` for the dry run, `true` for the commit run.

## 1. Dry run: counts before and after

The DO block ends by raising the report, which rolls back every write.

| table                    | before | after |
| ------------------------ | ------ | ----- |
| legacy.class_members     | 0      | 0     |
| legacy.classes           | 2      | 2     |
| legacy.enrollments       | 0      | 0     |
| legacy.quest_progress    | 0      | 0     |
| legacy.quests            | 10     | 10    |
| legacy.submissions       | 0      | 0     |
| legacy.teacher_invites   | 2      | 2     |
| legacy.user_achievements | 0      | 0     |
| legacy.xp_events         | 0      | 0     |
| public.course_items      | 0      | 20    |
| public.course_modules    | 0      | 8     |
| public.courses           | 0      | 3     |
| public.enrollments       | 0      | 0     |
| public.item_progress     | 0      | 0     |
| public.profiles          | 2      | 2     |
| public.quest_secrets     | 0      | 10    |
| public.quests            | 0      | 10    |
| public.submissions       | 0      | 0     |
| public.user_achievements | 0      | 0     |
| public.xp_events         | 0      | 0     |

Courses the run would create:

| slug                     | title                          | visibility | status    | join_code | owned_by_admin | modules | items |
| ------------------------ | ------------------------------ | ---------- | --------- | --------- | -------------- | ------- | ----- |
| class-bacf6922           | Test 101                       | private    | draft     | YVA9YB    | false          | 0       | 0     |
| csc311                   | Mobile Application Programming | private    | published | CSC311    | true           | 4       | 10    |
| dart-flutter-foundations | Dart & Flutter Foundations     | public     | published | (none)    | true           | 4       | 10    |

Other results: `usernames_cleared: 0`, `quests_without_tests: []`.

Checked right after the dry run with `select count(*)` on dev: `"courses": 0 "items": 0 "quests": 0`, so nothing was written.

Raw CLI output of the dry run (the report is inside the error message):

```
Initialising login role...
{"_tag":"Error","error":{"code":"DbQueryUnexpectedStatusError","message":"unexpected status 400: {\"message\":\"Failed to run sql query: ERROR:  P0001: V1V2_REPORT {\\\"mode\\\": \\\"DRY RUN (rolled back)\\\", \\\"counts\\\": {\\\"legacy.quests\\\": {\\\"after\\\": 10, \\\"before\\\": 10}, \\\"public.quests\\\": {\\\"after\\\": 10, \\\"before\\\": 0}, \\\"legacy.classes\\\": {\\\"after\\\": 2, \\\"before\\\": 2}, \\\"public.courses\\\": {\\\"after\\\": 3, \\\"before\\\": 0}, \\\"public.profiles\\\": {\\\"after\\\": 2, \\\"before\\\": 2}, \\\"legacy.xp_events\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.xp_events\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"legacy.enrollments\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"legacy.submissions\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.enrollments\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.submissions\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.course_items\\\": {\\\"after\\\": 20, \\\"before\\\": 0}, \\\"legacy.class_members\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.item_progress\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.quest_secrets\\\": {\\\"after\\\": 10, \\\"before\\\": 0}, \\\"legacy.quest_progress\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.course_modules\\\": {\\\"after\\\": 8, \\\"before\\\": 0}, \\\"legacy.teacher_invites\\\": {\\\"after\\\": 2, \\\"before\\\": 2}, \\\"legacy.user_achievements\\\": {\\\"after\\\": 0, \\\"before\\\": 0}, \\\"public.user_achievements\\\": {\\\"after\\\": 0, \\\"before\\\": 0}}, \\\"courses\\\": [{\\\"slug\\\": \\\"class-bacf6922\\\", \\\"items\\\": 0, \\\"title\\\": \\\"Test 101\\\", \\\"status\\\": \\\"draft\\\", \\\"modules\\\": 0, \\\"join_code\\\": \\\"YVA9YB\\\", \\\"visibility\\\": \\\"private\\\", \\\"owned_by_admin\\\": false}, {\\\"slug\\\": \\\"csc311\\\", \\\"items\\\": 10, \\\"title\\\": \\\"Mobile Application Programming\\\", \\\"status\\\": \\\"published\\\", \\\"modules\\\": 4, \\\"join_code\\\": \\\"CSC311\\\", \\\"visibility\\\": \\\"private\\\", \\\"owned_by_admin\\\": true}, {\\\"slug\\\": \\\"dart-flutter-foundations\\\", \\\"items\\\": 10, \\\"title\\\": \\\"Dart & Flutter Foundations\\\", \\\"status\\\": \\\"published\\\", \\\"modules\\\": 4, \\\"join_code\\\": null, \\\"visibility\\\": \\\"public\\\", \\\"owned_by_admin\\\": true}], \\\"usernames_cleared\\\": 0, \\\"quests_without_tests\\\": []}\\nCONTEXT:  PL/pgSQL function inline_code_block line 197 at RAISE\\n\"}"}}
```

## 2. Commit run

The human said "go" after seeing the dry run. The commit run exited 0.

Read back from dev afterwards with `supabase db query --linked`:

```
"courses": 3 "enrollments": 0 "items": 20 "legacy_classes": 2 "legacy_invites": 2 "legacy_quests": 10 "modules": 8
"no_account_type": 0 "profiles": 2 "progress": 0 "quests": 10 "secrets": 10 "secrets_no_solution": 10 "validated": 0 "xp_events": 0
```

The course rows match the dry-run table: slugs, visibility, status, join codes and admin ownership are identical. **Every committed count equals the dry-run "after" column.**

## 3. Live access check on dev, as `anon` (the browser key)

Only HTTP status codes were recorded, no row data.

```
quests / quest_secrets / xp_events / profiles / public_profiles / courses / enrollments   anon read  -> HTTP 401
xp_events   anon write -> HTTP 401
award_xp    anon rpc   -> HTTP 401
quests body: {"code":"42501", ..., "message":"permission denied for table quests"}
snippets (control, anon-readable by design): HTTP 200
```

## Notes

- `public.profiles` was 1 at the start of the session (REST `count=exact`) and 2 at the dry run. A second account was created on dev in between. `class-bacf6922` (Test 101) is owned by its v1 teacher profile, which isn't the admin profile.
- Local rehearsal on synthetic v1 rows (`supabase/scripts/v1_fixture_local.sql`):
  - the dry run left 0 courses;
  - the commit run gave 3 courses, 20 items and 9 secrets, with XP unchanged (40);
  - a second run fails with "already migrated".
