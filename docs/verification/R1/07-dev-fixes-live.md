# Verifier fixes live on dev (2026-09-29)

The human said "push". `supabase db push --linked --yes` output:

```
Do you want to push these migrations to the remote database?
 • 20260929130000_r1_verifier_fixes.sql
 [Y/n] y
Applying migration 20260929130000_r1_verifier_fixes.sql...
{"upToDate":false,"dryRun":false,"migrations":["20260929130000_r1_verifier_fixes.sql"],...,"message":"Finished supabase db push."}
```

Checks afterwards:

```
# supabase migration list --linked (last two rows; all 7 versions match local)
"local":"20260929120500","remote":"20260929120500"
"local":"20260929130000","remote":"20260929130000"

# helpers are no longer reachable through the Data API (anon key)
anon rpc item_course_id   -> HTTP 404
anon rpc can_view_course  -> HTTP 404
anon rpc is_admin         -> HTTP 404

# supabase db query --linked
"courses": 3 "items": 20 "onboarded_check": 1 "private_helpers": 12 "secrets": 10
```

`onboarded_check: 1` means `profiles_onboarded_needs_username` exists and is validated against dev's existing rows. Data is unchanged from the R1.3 commit run (`04-dev-data-migration.md`).
