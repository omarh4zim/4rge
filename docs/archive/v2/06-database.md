# 06 — Database (Supabase / Postgres) — v2

## Rules

- Every schema change is a migration file in `/supabase/migrations`. No ad-hoc DDL through the dashboard or MCP.
- RLS is enabled on **every** table, default deny. The service-role key is used only in server code.
- Regenerate types after every migration: `supabase gen types typescript` → `lib/supabase/types.ts`.
- `security definer` functions always `set search_path = ''`, check `auth.uid()` explicitly, and are the only way to do privileged writes (joining by code, awarding XP).
- History starts at `20260929120000_v1_baseline.sql`, which is the dev project's real v1 schema (R1). The original v1 files didn't apply to a fresh DB and are kept in `supabase/migrations_v1_archive/` for reference only.
- Two layers of access control: table/column **privileges** decide what `anon`/`authenticated` may touch at all, and RLS decides which rows. Nothing is granted by default. Each table's grants live next to its policies in `…_v2_rls.sql`.

## What changed from v1 (and why)

| v1 (current app)                                    | v2                                                                     | Reason                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------- |
| `classes` + one `enrollments` row per user (UNIQUE) | `courses` (public/private) + many enrollments per user                 | Users take several courses; public + private coexist     |
| `classes` readable by anyone                        | Private courses readable only by owner and enrolled users              | Private courses must never be listable                   |
| `quests` with `module` int                          | `courses → course_modules → course_items`; quests are one kind of item | Teachers build real course structure                     |
| Tests/solutions next to quest rows                  | `quest_secrets` table with **no** client policy                        | Students must never be able to fetch tests or solutions  |
| `role` text                                         | `account_type` + `is_admin`                                            | Self-selected type is safe; admin is never self-selected |

## Schema

```sql
create extension if not exists citext;

create type account_type as enum ('student','teacher','self_learner');
create type course_visibility as enum ('public','private');
create type course_status as enum ('draft','published','archived');
create type item_kind as enum ('lesson','material','practice','quest','quiz','replay');
create type progress_status as enum ('not_started','in_progress','completed');

-- PROFILES -----------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username citext unique check (username::text ~ '^[a-z][a-z0-9_]{2,19}$'),  -- ::text makes the regex case-sensitive, so only lowercase is stored
  display_name text,
  avatar_url text,
  account_type account_type,               -- null until onboarding step A
  is_admin boolean not null default false, -- set by hand in SQL, never by the app
  institution text,
  timezone text not null default 'UTC',
  total_xp int not null default 0,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_active_date date,
  onboarded_at timestamptz,                -- middleware gate
  username_changed_at timestamptz,
  public_profile boolean not null default false,  -- R3 opt-in (doc 04); user-updatable
  created_at timestamptz not null default now()
);
-- Public, safe columns only (used by leaderboards, profiles, rosters).
-- NOT security_invoker: profiles RLS is own-row only, so an invoker view would show each user only themselves.
-- The view is the one place other users' profiles are readable; granted to `anon` and `authenticated`.
-- Only onboarded users appear, and only to callers allowed to see them (r3_public_profile_optin):
-- public_profile = true, yourself, teachers of public published courses, and, for signed-in callers,
-- your teacher, your students (any enrollment in a course you own) and classmates in a PRIVATE course.
create view public_profiles with (security_barrier = true) as
  select id, username, display_name, avatar_url, total_xp, current_streak, public_profile from profiles
  where username is not null and onboarded_at is not null and (<visibility rule above>);

-- QUESTS (graded) ----------------------------------------------------------
create table quests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles,
  track text not null check (track in ('dart','flutter')),  -- was A/B
  instructions_md text not null,
  starter_code text not null,
  visible_checks jsonb not null default '[]', -- human-readable check descriptions only
  validated_at timestamptz,                  -- set only by the validation gate (12-teaching.md)
  created_at timestamptz not null default now()
);
create table quest_secrets (                 -- NO client RLS policies at all
  quest_id uuid primary key references quests on delete cascade,
  solution_code text,                        -- null = no solution yet; the validation gate can't pass (migrated v1 quests)
  test_code text not null
);

-- COURSES ------------------------------------------------------------------
create table courses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete restrict,
  slug text not null unique,                 -- e.g. 'csc311-fall-2026'
  code_label text,                           -- display code, e.g. 'CSC 311'
  title text not null,
  description text,
  term text,                                 -- e.g. 'Fall 2026'
  cover_color text,
  visibility course_visibility not null default 'private',
  status course_status not null default 'draft',
  join_code text unique,                     -- private only; 8 chars, unambiguous alphabet
  join_code_enabled boolean not null default true,
  leaderboard_hidden boolean not null default false,  -- R3; teacher toggle in R6
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (visibility = 'private' or join_code is null)
);

create table course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  title text not null,                      -- e.g. 'Week 3 · Lists'
  description text,
  position int not null,
  release_at timestamptz                    -- optional scheduled release
);

create table course_items (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references course_modules on delete cascade,
  kind item_kind not null,
  title text not null,
  position int not null,
  published boolean not null default false,
  xp int not null default 0 check (xp between 0 and 150),  -- R3 cap (doc 04 max + bonus)
  due_at timestamptz,
  body_md text,                             -- lesson text / practice instructions
  material_path text,                       -- storage path for 'material' (PDF)
  starter_code text,                        -- practice / quest starter
  quest_id uuid references quests,          -- for kind = 'quest'
  quiz jsonb,                               -- for kind = 'quiz': {questions:[{id, prompt, multiple?, choices:[{id,text}]}]}
                                            -- correct ids live in quiz_secrets.answers {questionId: [choiceId,...]}; pass = ≥70% (R3)
  replay_id uuid,                           -- for kind = 'replay' (live session)
  created_at timestamptz not null default now()
);

create table quiz_secrets (                  -- NO client RLS policies at all
  item_id uuid primary key references course_items on delete cascade,
  answers jsonb not null
);

-- ENROLLMENT & PROGRESS ----------------------------------------------------
create table enrollments (
  user_id uuid references profiles on delete cascade,
  course_id uuid references courses on delete cascade,
  enrolled_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active','removed','left')),
  primary key (user_id, course_id)
);

create table item_progress (
  user_id uuid references profiles on delete cascade,
  item_id uuid references course_items on delete cascade,
  status progress_status not null default 'not_started',
  draft_code text check (length(draft_code) < 50000),
  attempts int not null default 0,
  hints_used int not null default 0,
  completed_at timestamptz,
  primary key (user_id, item_id)
);

create table submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  item_id uuid not null references course_items on delete cascade,
  code text not null check (length(code) < 50000),
  passed boolean not null,
  results jsonb,                            -- per-check results + normalized error key (for insights)
  error_key text,                           -- e.g. 'null_check_on_null' (grouped in teacher insights)
  duration_ms int,
  created_at timestamptz not null default now()
);

create table xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  item_id uuid references course_items,
  reason text not null,
  amount int not null,
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, item_id, reason)  -- idempotent XP, also for item-less XP (reason carries the date, e.g. 'daily:2026-09-29')
);

create table user_achievements (
  user_id uuid references profiles on delete cascade,
  achievement_id text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- TEACHING -----------------------------------------------------------------
create table course_announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  author_id uuid not null references profiles,
  body_md text not null,
  created_at timestamptz not null default now()
);

create table live_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  host_id uuid not null references profiles,
  title text,
  status text not null default 'live' check (status in ('live','ended')),
  current_code text,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create table live_snapshots (                 -- code timeline for replay + checkpoints
  id bigserial primary key,
  session_id uuid not null references live_sessions on delete cascade,
  code text not null,
  label text,                                 -- non-null = teacher-pinned checkpoint
  created_at timestamptz not null default now()
);

-- SANDBOX ------------------------------------------------------------------
create table snippets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  title text not null default 'Untitled',
  code text not null check (length(code) < 100000),
  is_public boolean not null default false,
  share_slug text unique,                     -- /s/[share_slug]; 10 random chars (unambiguous base62), set by the
                                              -- shareSnippet action on first share and kept on unshare, so re-sharing
                                              -- restores the same link. The page only resolves while is_public (RLS).
  forked_from uuid references snippets on delete set null,
  updated_at timestamptz not null default now()
);

-- NOTIFICATIONS ------------------------------------------------------------
create table notifications (
  id bigserial primary key,
  user_id uuid not null references profiles on delete cascade,
  kind text not null,                          -- 'announcement' | 'due_soon' | 'live_started' | 'achievement'
  payload jsonb not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
```

Indexes on every FK, plus `(user_id, created_at)` on submissions/xp_events, `(course_id, position)` on modules, `(module_id, position)` on items.

## Access rules (RLS summary)

Helper functions (security definer, stable) live in the `private` schema. The Data API doesn't expose it, so they can't be called as RPCs; only `authenticated` may execute them, and only from inside policies. They are `is_course_owner(course_id)`, `is_enrolled(course_id)`, `can_view_course(course_id)` (public+published, or owner, or actively enrolled), `can_view_item`, `is_admin`, `is_teacher` and `can_use_quest`, plus id lookups.

| Table                         | Read                                                                                                                                                                                 | Write                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| profiles                      | own row (full)                                                                                                                                                                       | own row, but **not** `is_admin`, `total_xp`, streak columns (column grants); a teacher can't change `account_type` while owning non-archived courses (trigger); `onboarded_at` requires a `username` (check) and an `account_type`, and can't be changed once set; username: not reserved, can't be cleared, changeable once per 30 days after the first pick, `username_changed_at` is server-owned (trigger `guard_profile_update`) |
| public_profiles (view)        | anyone, incl. signed out (R3)                                                                                                                                                        | —                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| courses                       | `can_view_course(id)`; signed-out (`anon`): public + published only, no join-code columns. Private courses are **never** returned to non-members, so they can't be listed or guessed | create: teachers and admins only; update/delete: owner only; `visibility='public'` only if `is_admin` (going public clears the join code); `join_code` only via `rotate_join_code`                                                                                                                                                                                                                                                    |
| course_modules, course_items  | `can_view_course(course)` and (published, or owner) and (`release_at` passed, or owner)                                                                                              | course owner; an item's `quest_id` must be a quest the owner authored                                                                                                                                                                                                                                                                                                                                                                 |
| quests                        | via an item the user can view, or author                                                                                                                                             | author; `validated_at` only by the service role                                                                                                                                                                                                                                                                                                                                                                                       |
| quest_secrets, quiz_secrets   | **nobody** (service role only)                                                                                                                                                       | service role only                                                                                                                                                                                                                                                                                                                                                                                                                     |
| enrollments                   | own rows; course owner sees their course's rows                                                                                                                                      | only through RPCs `enroll_public(course_id)` and `join_course_by_code(code)`; user can set own **active** row to `left`; owner can set `removed`, and a removed student can't rejoin by code                                                                                                                                                                                                                                          |
| item_progress                 | own; course owner for their items                                                                                                                                                    | own `draft_code`/`hints_used`; status only through server RPC (`complete_item` for lessons/quizzes; the grading runner in R5)                                                                                                                                                                                                                                                                                                         |
| submissions, xp_events        | own; course owner for their items                                                                                                                                                    | service role only                                                                                                                                                                                                                                                                                                                                                                                                                     |
| course_announcements          | enrolled + owner                                                                                                                                                                     | owner                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| live_sessions, live_snapshots | enrolled + owner                                                                                                                                                                     | host (owner)                                                                                                                                                                                                                                                                                                                                                                                                                          |
| snippets                      | owner only (R4: no table reads of others' rows; shared snippets via `get_shared_snippet` / `public_snippets_of`)                                                                     | owner; clients may write only `title`, `code` (+ `owner_id`, `forked_from` on insert); `is_public`/`share_slug` only via `share_snippet` / `unshare_snippet`                                                                                                                                                                                                                                                                          |
| notifications                 | own                                                                                                                                                                                  | service role (triggers); user marks read                                                                                                                                                                                                                                                                                                                                                                                              |

### Storage

- Bucket `course-materials` (private). Path `courses/<course_id>/<file>`. Read: the owner, or anyone who can see (published, released) a material item whose `material_path` is that file (R3; unreleased handouts stay private and other files can't be listed); write/delete if owner. PDF only, ≤25 MB. Serve via short-lived signed URLs.
- Bucket `avatars` (public read, owner write, image types, ≤2 MB).

## RPCs

- `join_course_by_code(code text) returns courses` — normalizes the code (uppercase, trim), checks `join_code_enabled` and `status='published'`, inserts the enrollment (idempotent), returns minimal course info. An unknown, disabled or draft code returns **0 rows** (not an error).
- **Join-code guessing limit (R2):** both `join_course_by_code` and `preview_course_by_code` are callable straight from the browser, so the limit lives inside them, not in the API layer: 10 **failed** lookups per hour per user, one budget shared by both RPCs; successful joins don't count. Over the limit they raise SQLSTATE `RL429` ("too many attempts"). Failed lookups return 0 rows instead of raising, because a raise would roll back the recorded attempt.
- `check_rate_limit(key, max, window_seconds) returns boolean` — service role only. Consumes one attempt for `key` (e.g. `login:<ip>:<identifier>`) and returns false once `max` is reached inside the window. Server actions use it for the doc 07 limits. Hits live in `private.rate_limit_hits` (no grants).
- `compile_cache_get(hash)` / `compile_cache_put(hash, result, delta_dill)` — service role only (R4). The `/api/code/compile` route's content-hash cache (doc 13 §1): `hash` is the SHA-256 hex of the source plus the compiler pin; entries live 7 days and are swept on write; the first write of a hash wins. Rows live in `private.compile_cache` (no grants, no policies). It holds compiler output only, never grades. Bounded (R4 security review): entries ≤ 192 KB, at most 500, 24 h TTL.
- `get_shared_snippet(slug)` — anon + authenticated. One shared snippet (`id, title, code, updated_at, author`); `author` is the username only if that profile is public. No owner ids; nothing can be listed.
- `public_snippets_of(username)` — anon + authenticated. Up to 12 shared snippets of a public profile (or your own).
- `share_snippet(id)` / `unshare_snippet(id)` — authenticated, owner only, onboarded only. Share makes the slug server-side (10 chars, unambiguous base62, kept on unshare) and counts against the `snippetWrite` limit (60 / 10 min; error `RL429`).
- `preview_course_by_code(code)` — returns title + teacher display name only, for the "You're about to join…" confirmation.
- `enroll_public(course_id)` — only for public + published courses.
- `resolve_username_email(username)` — service role only (login by username).
- `award_xp(user_id, item_id, reason, amount)` — service role only; idempotent; updates streak in the same transaction using the user's timezone.
- **R3 read-only RPCs** (security definer, public-profile fields only):
  - `course_outline(course_id)` — authenticated; every module of a course the caller may view, **including unreleased ones** (title, `release_at`, `released`; the description only once released), never their items. Drives the "Opens Oct 12" locked sections.
  - `course_item_counts(course_ids[])` — anon + authenticated; published, released item counts for course cards. Anon gets public + published courses only.
  - `leaderboard(scope 'global'|'course', period 'all'|'week', course_id, limit ≤100)` — global for anyone; course scope for the owner or active members, refused (42501) when `courses.leaderboard_hidden` and the caller isn't the owner. Weekly = `xp_events` of the last 7 days. Returns the top N plus the caller's own row (`is_me`), and `is_public` (whether the row may link to `/u/[username]`). Global boards list `public_profile` users only (plus the caller); course boards list members visible through `public_profiles`.
  - `profile_badges(username)`, `profile_activity(username)` — anon + authenticated; earned achievement ids, and XP per local day over the last year (heatmap). Empty unless the profile is public or the caller's own.
  - `usernames_taken(names[])` — authenticated only; which of up to 10 names belong to other users (onboarding's availability check, since the view no longer lists private users). Names only, never ids.
- `complete_item(user_id, item_id, reason 'lesson_read'|'quiz_pass', xp)` — service role only. The item must be a published, released lesson/quiz in a published course and the user an active member; marks `item_progress` completed and calls `award_xp` (XP clamped to 0–150). Refuses the course owner. Idempotent.
- `rotate_join_code(course_id)` — owner only, private courses only. This is the only way a course gets a join code (8 chars from an unambiguous alphabet); a new private course has none until it's called.

## Migration from v1 (one migration + one data script, run on a Supabase branch/dev first)

In R1 this became: `…_v1_baseline.sql` → `…_v1_to_legacy.sql` → the v2 migrations, plus `supabase/scripts/v1_to_v2_data.sql`. That script is dry-run by default and prints row counts. `supabase/scripts/v1_fixture_local.sql` rehearses it locally.

1. Create v2 tables alongside v1. v1 reuses the names `courses`, `enrollments`, `quests`, `submissions`, `xp_events`, `user_achievements` and `progress_status`, so every v1 object except `profiles` moves to a `legacy` schema. That schema isn't exposed by the Data API and has every privilege revoked. `profiles` is altered in place: `email` is dropped, because it lives in `auth.users`.
2. Public course: **"Dart & Flutter Foundations"**, owner = your admin profile, `visibility='public'`, `status='published'`. Move the existing default-track quests into it as modules/items.
3. Private course: **CSC 311 · Mobile Application Programming**, owner = a teacher account (the real teacher's once they sign up; a demo teacher until then), keep the existing join code `CSC311` for continuity, then rotate to an 8-char code before real use.
4. Copy v1 quest tests into `quest_secrets`. v1 has no solutions, so `solution_code` stays null until one is added. Set `validated_at` only after the validation gate re-runs them (R5.4).
5. Map `quest_progress` → `item_progress` and v1 enrollments → v2 enrollments. XP totals are unchanged.
6. Map `role='teacher'` → `account_type='teacher'`, everyone else → `student`; set `onboarded_at` for users who already have a username.
7. Verify row counts before and after, then drop the `legacy` schema and the leftover v1 profile columns (`role`, `goal`, `experience`, `streak_freezes`, `public_profile`, `level`, `streak_count`) in a **separate, later** migration once the app no longer references them. **Done in R3:** `…_r3_drop_legacy.sql` drops both once the app stopped using them; `v1_to_v2_data.sql` and `v1_fixture_local.sql` are kept as history and can no longer run.
