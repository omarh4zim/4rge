# v1 migrations (archived in R1, not applied)

These nine files are the pre-rebuild migrations. They are kept for history only. The Supabase CLI doesn't read this folder.

They were archived because they can't build a database (see `docs/verification/R0/current-state.md` §2):

- `CREATE POLICY IF NOT EXISTS` isn't valid Postgres.
- The `user_role` enum is never created.
- Two files share version `20260927000000`.
- One file is empty.
- The dev project was also edited by hand beyond them. RLS is off on most tables and `anon` has `GRANT ALL`.

`supabase/migrations/20260929120000_v1_baseline.sql` replaces them. It is the dev project's real schema, taken from a schema-only dump on 2026-09-29. On the dev project that version is recorded as already applied, and these nine versions are marked reverted in the migration history (`supabase migration repair`).
