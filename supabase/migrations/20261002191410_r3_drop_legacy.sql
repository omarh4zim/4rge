-- R3.7 (REBUILD-PLAN) / doc 06 §Migration: the app no longer reads any v1
-- table or profile column (R3 removed every use; `tsc` with the typed
-- clients and grep show none). v1 data was copied into v2 by
-- supabase/scripts/v1_to_v2_data.sql in R1, in a separate step, so this
-- migration only deletes.
--
-- DESTRUCTIVE. Before pushing to a shared project, take a dump:
--   supabase db dump --linked --schema legacy -f legacy-backup.sql

do $$
declare
  r record;
  v_count bigint;
begin
  -- Row counts for the record (shown by `supabase db push` / reset).
  for r in
    select c.relname
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'legacy' and c.relkind = 'r'
    order by c.relname
  loop
    execute format('select count(*) from legacy.%I', r.relname) into v_count;
    raise notice 'dropping legacy.%: % rows', r.relname, v_count;
  end loop;
exception when others then
  -- Counting is informational only; never block the drop on it.
  raise notice 'legacy row counts unavailable: %', sqlerrm;
end;
$$;

-- v1 profile columns (doc 06). `role` is typed legacy.user_role, so it goes
-- before the schema.
alter table public.profiles
  drop column if exists role,
  drop column if exists goal,
  drop column if exists experience,
  drop column if exists streak_freezes,
  drop column if exists public_profile,
  drop column if exists level,
  drop column if exists streak_count;

drop schema if exists legacy cascade;
