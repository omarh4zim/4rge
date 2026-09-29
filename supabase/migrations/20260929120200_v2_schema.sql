-- v2 schema (docs/06-database.md §Schema). RLS, grants and policies are in
-- the next migration; nothing here is reachable by clients until then
-- because default privileges are reset there before any grant.

create extension if not exists citext with schema extensions;

create type public.account_type as enum ('student','teacher','self_learner');
create type public.course_visibility as enum ('public','private');
create type public.course_status as enum ('draft','published','archived');
create type public.item_kind as enum ('lesson','material','practice','quest','quiz','replay');
create type public.progress_status as enum ('not_started','in_progress','completed');

-- PROFILES (altered in place; v1 columns role/goal/experience/streak_freezes/
-- public_profile/level/streak_count stay until the v1 cleanup migration) ----
alter table public.profiles drop column email;  -- email lives in auth.users only

alter table public.profiles drop constraint profiles_username_check;
alter table public.profiles alter column username type extensions.citext;
-- NOT VALID: enforced for every new write; existing rows are checked by the
-- v1→v2 data script, which clears non-conforming usernames and then validates.
alter table public.profiles add constraint profiles_username_check
  check (username::text ~ '^[a-z][a-z0-9_]{2,19}$') not valid;

alter table public.profiles
  add column account_type public.account_type,          -- null until onboarding step A
  add column is_admin boolean not null default false,   -- set by hand in SQL, never by the app
  add column institution text,
  add column onboarded_at timestamptz,                  -- middleware gate
  add column username_changed_at timestamptz;

update public.profiles set timezone = 'UTC' where timezone is null;
update public.profiles set created_at = now() where created_at is null;
alter table public.profiles alter column timezone set not null;
alter table public.profiles alter column created_at set not null;

-- Public, safe columns only (leaderboards, public profiles, rosters).
-- Deliberately NOT security_invoker: profiles RLS is own-row only, so an
-- invoker view would show each user only themselves. The view is the one
-- place other users' profiles are readable, and it has no private columns.
create view public.public_profiles with (security_barrier = true) as
  select id, username, display_name, avatar_url, total_xp, current_streak
  from public.profiles;

-- New auth user → bare profile. No fake username: onboarding sets it (doc 11).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- QUESTS (graded) ----------------------------------------------------------
create table public.quests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles,
  track text not null check (track in ('dart','flutter')),
  instructions_md text not null,
  starter_code text not null,
  visible_checks jsonb not null default '[]',
  validated_at timestamptz,                  -- set only by the validation gate
  created_at timestamptz not null default now()
);
create table public.quest_secrets (          -- NO client RLS policies at all
  quest_id uuid primary key references public.quests on delete cascade,
  solution_code text,                        -- null = no solution yet, so the validation gate can't pass (migrated v1 quests)
  test_code text not null
);

-- COURSES ------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete restrict,
  slug text not null unique,
  code_label text,
  title text not null,
  description text,
  term text,
  cover_color text,
  visibility public.course_visibility not null default 'private',
  status public.course_status not null default 'draft',
  join_code text unique,
  join_code_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (visibility = 'private' or join_code is null)
);

create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  title text not null,
  description text,
  position int not null,
  release_at timestamptz
);

create table public.course_items (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules on delete cascade,
  kind public.item_kind not null,
  title text not null,
  position int not null,
  published boolean not null default false,
  xp int not null default 0,
  due_at timestamptz,
  body_md text,
  material_path text,
  starter_code text,
  quest_id uuid references public.quests,
  quiz jsonb,
  replay_id uuid,
  created_at timestamptz not null default now()
);

create table public.quiz_secrets (           -- NO client RLS policies at all
  item_id uuid primary key references public.course_items on delete cascade,
  answers jsonb not null
);

-- ENROLLMENT & PROGRESS ----------------------------------------------------
create table public.enrollments (
  user_id uuid references public.profiles on delete cascade,
  course_id uuid references public.courses on delete cascade,
  enrolled_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active','removed','left')),
  primary key (user_id, course_id)
);

create table public.item_progress (
  user_id uuid references public.profiles on delete cascade,
  item_id uuid references public.course_items on delete cascade,
  status public.progress_status not null default 'not_started',
  draft_code text check (length(draft_code) < 50000),
  attempts int not null default 0,
  hints_used int not null default 0,
  completed_at timestamptz,
  primary key (user_id, item_id)
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  item_id uuid not null references public.course_items on delete cascade,
  code text not null check (length(code) < 50000),
  passed boolean not null,
  results jsonb,
  error_key text,
  duration_ms int,
  created_at timestamptz not null default now()
);

create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  item_id uuid references public.course_items,
  reason text not null,
  amount int not null,
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, item_id, reason)
);

create table public.user_achievements (
  user_id uuid references public.profiles on delete cascade,
  achievement_id text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- TEACHING -----------------------------------------------------------------
create table public.course_announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  author_id uuid not null references public.profiles,
  body_md text not null,
  created_at timestamptz not null default now()
);

create table public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  host_id uuid not null references public.profiles,
  title text,
  status text not null default 'live' check (status in ('live','ended')),
  current_code text,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create table public.live_snapshots (
  id bigserial primary key,
  session_id uuid not null references public.live_sessions on delete cascade,
  code text not null,
  label text,
  created_at timestamptz not null default now()
);

-- SANDBOX ------------------------------------------------------------------
create table public.snippets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  title text not null default 'Untitled',
  code text not null check (length(code) < 100000),
  is_public boolean not null default false,
  share_slug text unique,
  forked_from uuid references public.snippets on delete set null,
  updated_at timestamptz not null default now()
);

-- NOTIFICATIONS ------------------------------------------------------------
create table public.notifications (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null,
  payload jsonb not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- updated_at maintenance ---------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger courses_set_updated_at before update on public.courses
  for each row execute function public.set_updated_at();
create trigger snippets_set_updated_at before update on public.snippets
  for each row execute function public.set_updated_at();

-- INDEXES: every FK, plus the listed composites -----------------------------
create index on public.quests (author_id);
create index on public.courses (owner_id);
create index on public.course_modules (course_id, position);
create index on public.course_items (module_id, position);
create index on public.course_items (quest_id);
create index on public.enrollments (course_id);
create index on public.item_progress (item_id);
create index on public.submissions (user_id, created_at);
create index on public.submissions (item_id);
create index on public.xp_events (user_id, created_at);
create index on public.xp_events (item_id);
create index on public.course_announcements (course_id);
create index on public.course_announcements (author_id);
create index on public.live_sessions (course_id);
create index on public.live_sessions (host_id);
create index on public.live_snapshots (session_id);
create index on public.snippets (owner_id);
create index on public.snippets (forked_from);
create index on public.notifications (user_id, created_at);
