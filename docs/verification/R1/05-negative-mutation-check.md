# Negative check: the pgTAP suite fails when an R0 hole is reopened

Run on local (2026-09-29) to show the tests aren't vacuous.

1. Reopen two v1 holes on local only:

```sql
grant insert on public.xp_events to authenticated;
create policy mut on public.xp_events for insert to authenticated with check (true);
grant insert on public.enrollments to authenticated;
create policy mut on public.enrollments for insert to authenticated with check (user_id = auth.uid());
```

2. `supabase test db` output:

```
# Failed test 1: "student cannot insert xp_events"
Failed 1/12 subtests
/Projects/fluttercraft/supabase/tests/02_profiles.test.sql .... ok
/Projects/fluttercraft/supabase/tests/03_courses.test.sql ..... ok
# Failed test 1: "direct insert into enrollments is denied"
Failed 1/19 subtests
/Projects/fluttercraft/supabase/tests/01_xp.test.sql        (Wstat: 0 Tests: 12 Failed: 1)
  Failed test:  1
/Projects/fluttercraft/supabase/tests/04_enrollment.test.sql (Wstat: 0 Tests: 19 Failed: 1)
  Failed test:  1
Result: FAIL
```

3. Drop the policies and revoke the grants again, then re-run `supabase test db`: `Result: PASS`.

To repeat it, run those statements with `docker exec -i supabase_db_fluttercraft psql -U postgres -c "…"`, then `supabase test db`, then revert.
