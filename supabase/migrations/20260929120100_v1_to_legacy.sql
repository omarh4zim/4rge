-- Move every v1 object except `profiles` out of `public` into `legacy`.
--
-- Why: v2 reuses the names courses / enrollments / quests / submissions /
-- xp_events / user_achievements / progress_status. v1 data is kept (not
-- dropped) until R3 is done; a separate, later migration drops `legacy`.
-- `legacy` is not in the Data API's exposed schemas (config.toml api.schemas)
-- and every privilege on it is revoked, which also closes the open v1 holes
-- (RLS was off on most v1 tables and anon had GRANT ALL).
-- `profiles` stays in `public` and is altered in place by the v2 schema migration.

create schema if not exists legacy;

-- v1 triggers/functions that would keep acting on moved tables.
drop trigger if exists on_xp_event_inserted on public.xp_events;
drop function if exists public.update_total_xp();
-- On dev the v1 signup trigger lives in the auth schema (not in the public-only
-- baseline dump). The v2 schema migration recreates it with the v2 function.
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- v1 profile policies (public_profile flag exposed every column incl. email).
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profile." on public.profiles;
drop policy if exists "Users can view their own profile." on public.profiles;

alter table public.achievements      set schema legacy;
alter table public.assignments       set schema legacy;
alter table public.class_members     set schema legacy;
alter table public.classes           set schema legacy;
alter table public.courses           set schema legacy;
alter table public.enrollments       set schema legacy;
alter table public.levels            set schema legacy;
alter table public.project_files     set schema legacy;
alter table public.projects          set schema legacy;
alter table public.quest_progress    set schema legacy;
alter table public.quests            set schema legacy;
alter table public.submissions       set schema legacy;
alter table public.teacher_invites   set schema legacy;
alter table public.user_achievements set schema legacy;
alter table public.xp_events         set schema legacy;

alter type public.difficulty      set schema legacy;
alter type public.progress_status set schema legacy;
alter type public.quest_kind      set schema legacy;
alter type public.user_role       set schema legacy;  -- still the type of profiles.role until the v1 cleanup migration

revoke all on all tables in schema legacy from public, anon, authenticated, service_role;
revoke all on schema legacy from public, anon, authenticated, service_role;
