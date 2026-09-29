# R1 status (paused 2026-09-29)

R1 is paused: the local work is done and nothing has been run against the dev project. **Don't run `supabase db push`, `supabase migration repair` or the data script against dev until the human says so.**

## Done (local only, branch `rebuild`)

| Commit    | What                                                                         |
| --------- | ---------------------------------------------------------------------------- |
| `bc9f07f` | docs: pin wording (8f0ff6e + Flutter 3.47.5), compile hosting deferred to R4 |
| `f5bf0a6` | `supabase init`, 9 v1 migrations archived, v1 baseline from the dev schema   |
| `d3d4e1d` | v1 objects moved to a closed `legacy` schema                                 |
| `3822992` | v2 schema; doc 06 updated                                                    |
| `d5de357` | v2 grants, RLS helpers and policies                                          |
| `b2943ba` | v2 RPCs                                                                      |
| `d2b7263` | storage buckets                                                              |
| `12b8b2e` | pgTAP suite                                                                  |
| `6ec0aaa` | v1→v2 data script (dry run by default) + local fixture                       |
| `58448c5` | regenerated `lib/supabase/types.ts`                                          |

Evidence so far:

- **Fresh DB:** `supabase db reset` applies all 6 migrations cleanly.
- **`supabase test db`:** 4 files, 68 tests, PASS. Reopening the XP and enrollment holes on local makes the matching tests fail.
- **Local data rehearsal:**
  - Dry run gave courses 0→3, modules 0→8, items 0→20, quests 0→10, quest_secrets 0→9; legacy tables unchanged.
  - Commit run kept `total_xp` and streaks the same.
  - A second run refuses ("already migrated").
- **tsc:** 11 errors, the same count with and without R1.

Found during R1:

- The dev DB had RLS off on most tables and `GRANT ALL` to `anon`.
- `backup-pre-r1.sql` is **schema-only** and holds no data.

## Waiting on the human

1. **Data backup:** `supabase db dump --linked --data-only -f backup-pre-r1-data.sql`.
2. **Admin profile id** (the one dev profile), which will own the public course. Also set `is_admin = true` on it by hand.
3. **"push"**, which allows the migration history repair and `supabase db push` against dev.
4. **"go"**, after reviewing the dev dry-run counts, which allows the committing data run.

## Exact next step (only after "push")

Run `supabase migration list --linked` and show the human the result. Then propose the exact commands, and don't run them yet:

- `supabase migration repair --linked --status applied 20260929120000`
- `supabase migration repair --linked --status reverted <each archived v1 version present in dev's history>`
- `supabase db push --linked`

After the push, run the data script as a dry run against dev with `-v admin_id=<id>` and show the row counts. Run it again with `-v commit=1` only after "go". Then regenerate types if needed, run `verify-phase`, write `REPORT.md`, and stop.
