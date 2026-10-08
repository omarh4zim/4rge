-- v3: practice-only tutor (docs/00-vision.md, docs/06-database.md).
-- 1) Drops every v2 feature the spec removed (public courses, items/quests,
--    XP, achievements, live class, snippets, notifications, compile cache).
-- 2) Adds the lecture → topic → examples/exercises content model, practice
--    attempts and progress, the tutor log, flags, exam prep and pulse reports.
-- Default deny: every new table has RLS on, explicit grants and policies.

-- ============================================================================
-- 1. DROP v2 FEATURES
-- ============================================================================

-- Storage policies that reference v2 tables go first.
drop policy if exists materials_read on storage.objects;
drop policy if exists materials_insert on storage.objects;
drop policy if exists materials_update on storage.objects;
drop policy if exists materials_delete on storage.objects;

drop view if exists public.public_profiles;

drop table if exists public.notifications cascade;
drop table if exists public.snippets cascade;
drop table if exists public.live_snapshots cascade;
drop table if exists public.live_sessions cascade;
drop table if exists public.course_announcements cascade;
drop table if exists public.user_achievements cascade;
drop table if exists public.xp_events cascade;
drop table if exists public.submissions cascade;
drop table if exists public.item_progress cascade;
drop table if exists public.quiz_secrets cascade;
drop table if exists public.course_items cascade;
drop table if exists public.course_modules cascade;
drop table if exists public.quest_secrets cascade;
drop table if exists public.quests cascade;
drop table if exists private.compile_cache cascade;

drop function if exists public.award_xp(uuid, uuid, text, int);
drop function if exists public.complete_item(uuid, uuid, text, int);
drop function if exists public.course_item_counts(uuid[]);
drop function if exists public.course_outline(uuid);
drop function if exists public.enroll_public(uuid);
drop function if exists public.get_shared_snippet(text);
drop function if exists public.leaderboard(text, text, uuid, int);
drop function if exists public.profile_activity(text);
drop function if exists public.profile_badges(text);
drop function if exists public.public_snippets_of(text);
drop function if exists public.share_snippet(uuid);
drop function if exists public.unshare_snippet(uuid);
drop function if exists public.compile_cache_get(text);
drop function if exists public.compile_cache_put(text, text, text);
drop function if exists private.can_use_quest(uuid);
drop function if exists private.can_view_item(uuid);
drop function if exists private.item_course_id(uuid);
drop function if exists private.module_course_id(uuid);
drop function if exists private.session_course_id(uuid);

drop type if exists public.item_kind;
drop type if exists public.progress_status;

-- Profiles: no XP/streaks/public profiles.
alter table public.profiles
  drop column if exists total_xp,
  drop column if exists current_streak,
  drop column if exists longest_streak,
  drop column if exists last_active_date,
  drop column if exists public_profile;

-- Account types: student | teacher (self_learner is gone).
update public.profiles set account_type = 'student' where account_type = 'self_learner';
alter type public.account_type rename to account_type_v2;
create type public.account_type as enum ('student', 'teacher');
alter table public.profiles
  alter column account_type type public.account_type using account_type::text::public.account_type;
drop type public.account_type_v2;

-- Courses ("classes"): always private, no slug/visibility/leaderboard.
drop trigger if exists courses_clear_join_code_when_public on public.courses;
drop function if exists public.clear_join_code_when_public();
drop policy if exists courses_select_anon on public.courses;
drop policy if exists courses_insert on public.courses;
drop policy if exists courses_update on public.courses;
drop policy if exists courses_select on public.courses;
drop policy if exists courses_delete on public.courses;
drop function if exists public.join_course_by_code(text);
drop function if exists public.rotate_join_code(uuid);

alter table public.courses
  drop column if exists visibility,
  drop column if exists leaderboard_hidden,
  drop column if exists cover_color,
  drop column if exists slug;
drop type if exists public.course_visibility;

alter table public.courses
  alter column status set default 'published',
  add column tutor_daily_limit int not null default 30 check (tutor_daily_limit between 0 and 200),
  add column anonymize_questions boolean not null default true,
  add constraint courses_title_length check (length(title) between 1 and 200);

-- ============================================================================
-- 2. HELPERS
-- ============================================================================

create or replace function private.can_view_course(p_course_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course_id
      and (
        c.owner_id = auth.uid()
        or exists (
          select 1 from public.enrollments e
          where e.course_id = c.id and e.user_id = auth.uid() and e.status = 'active'
        )
      )
  );
$$;

-- New classes get a join code from the server; clients can't pick one.
create function private.assign_join_code()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_code text;
begin
  if new.join_code is null then
    loop
      v_code := private.generate_join_code();
      exit when not exists (select 1 from public.courses c where c.join_code = v_code);
    end loop;
    new.join_code := v_code;
  end if;
  return new;
end;
$$;
revoke all on function private.assign_join_code() from public, anon, authenticated;
create trigger courses_assign_join_code before insert on public.courses
  for each row execute function private.assign_join_code();

-- ============================================================================
-- 3. COURSES + ENROLLMENT RPCs
-- ============================================================================

create policy courses_select on public.courses
  for select to authenticated using (private.can_view_course(id));
create policy courses_insert on public.courses
  for insert to authenticated with check (owner_id = auth.uid() and private.is_teacher());
create policy courses_update on public.courses
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy courses_delete on public.courses
  for delete to authenticated using (owner_id = auth.uid());

revoke insert, update on public.courses from authenticated;
grant insert (owner_id, title, code_label, description, term, status, join_code_enabled,
              tutor_daily_limit, anonymize_questions)
  on public.courses to authenticated;
grant update (title, code_label, description, term, status, join_code_enabled,
              tutor_daily_limit, anonymize_questions)
  on public.courses to authenticated;

create function public.join_course_by_code(p_code text)
returns table (id uuid, title text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_key text;
  v_course public.courses;
  v_status text;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  v_key := 'join:' || v_uid::text;
  if current_setting('transaction_read_only')::boolean then
    raise exception 'call this with POST' using errcode = '25006';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_key));
  if private.rate_limit_exceeded(v_key, 10, 3600) then
    raise exception 'too many attempts' using errcode = 'RL429';
  end if;

  select * into v_course from public.courses c
  where c.join_code = upper(btrim(p_code))
    and c.join_code_enabled
    and c.status = 'published';
  if not found then
    perform private.rate_limit_record(v_key, 3600);
    return;
  end if;

  -- The owner "joining" their own class gets it back but no enrollment.
  if v_course.owner_id <> v_uid then
    select e.status into v_status from public.enrollments e
    where e.user_id = v_uid and e.course_id = v_course.id;

    if v_status = 'removed' then
      raise exception 'you were removed from this class; ask the teacher' using errcode = '42501';
    elsif v_status is null then
      insert into public.enrollments (user_id, course_id) values (v_uid, v_course.id)
      on conflict do nothing;
    elsif v_status = 'left' then
      update public.enrollments set status = 'active', enrolled_at = now()
      where user_id = v_uid and course_id = v_course.id;
    end if;
  end if;

  return query select v_course.id, v_course.title;
end;
$$;
revoke all on function public.join_course_by_code(text) from public, anon;
grant execute on function public.join_course_by_code(text) to authenticated;

create or replace function public.preview_course_by_code(p_code text)
returns table (title text, code_label text, teacher_name text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_key text;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  v_key := 'join:' || v_uid::text;
  if current_setting('transaction_read_only')::boolean then
    raise exception 'call this with POST' using errcode = '25006';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_key));
  if private.rate_limit_exceeded(v_key, 10, 3600) then
    raise exception 'too many attempts' using errcode = 'RL429';
  end if;
  return query
    select c.title, c.code_label, coalesce(p.display_name, p.username::text)
    from public.courses c join public.profiles p on p.id = c.owner_id
    where c.join_code = upper(btrim(p_code))
      and c.join_code_enabled
      and c.status = 'published';
  if not found then
    perform private.rate_limit_record(v_key, 3600);
  end if;
end;
$$;
revoke all on function public.preview_course_by_code(text) from public, anon;
grant execute on function public.preview_course_by_code(text) to authenticated;

create function public.rotate_join_code(p_course_id uuid)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_code text;
begin
  if auth.uid() is null or not private.is_course_owner(p_course_id) then
    raise exception 'not the owner of this class' using errcode = '42501';
  end if;
  loop
    v_code := private.generate_join_code();
    exit when not exists (select 1 from public.courses c where c.join_code = v_code);
  end loop;
  update public.courses set join_code = v_code where id = p_course_id;
  return v_code;
end;
$$;
revoke all on function public.rotate_join_code(uuid) from public, anon;
grant execute on function public.rotate_join_code(uuid) to authenticated;

-- Roster: safe columns of the class's students, for the owner only.
create function public.class_roster(p_course_id uuid)
returns table (user_id uuid, username text, display_name text, avatar_url text,
               enrolled_at timestamptz, status text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_course_owner(p_course_id) then
    raise exception 'not the owner of this class' using errcode = '42501';
  end if;
  return query
    select e.user_id, p.username::text, p.display_name, p.avatar_url, e.enrolled_at, e.status
    from public.enrollments e join public.profiles p on p.id = e.user_id
    where e.course_id = p_course_id
    order by p.username;
end;
$$;
revoke all on function public.class_roster(uuid) from public, anon;
grant execute on function public.class_roster(uuid) to authenticated;

-- ============================================================================
-- 4. CONTENT: lectures → topics → examples / exercises
-- ============================================================================

create type public.content_status as enum ('draft', 'published');
create type public.code_runtime as enum ('dart', 'flutter');
create type public.exercise_kind as enum ('predict', 'fix', 'fill', 'write', 'build', 'explain');
create type public.topic_level as enum ('new', 'learning', 'got_it');

create table public.lectures (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  position int not null default 0,
  label text check (length(label) <= 40),
  title text not null check (length(title) between 1 and 200),
  summary text check (length(summary) <= 2000),
  status public.content_status not null default 'draft',
  import_status text not null default 'uploaded'
    check (import_status in ('uploaded', 'extracting', 'outlining', 'generating', 'ready', 'failed')),
  import_error text,
  source_path text,
  slide_count int,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lecture_slides (
  lecture_id uuid not null references public.lectures on delete cascade,
  number int not null check (number > 0),
  text text not null default '',
  primary key (lecture_id, number)
);

-- Class code, exercise sheets and solutions attached to a lecture. Owner only:
-- solution files must never reach students.
create table public.lecture_files (
  id uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  name text not null check (length(name) between 1 and 200),
  kind text not null default 'code' check (kind in ('code', 'exercise', 'solution', 'other')),
  storage_path text,
  text_content text not null default '',
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  position int not null default 0,
  title text not null check (length(title) between 1 and 200),
  summary text check (length(summary) <= 1000),
  slide_from int,
  slide_to int,
  -- Understand: {sections:[{heading, body, slides:[int]}], checks:[{question, choices, answer, why}]}
  content jsonb not null default '{}'::jsonb,
  -- [{lecture_label, title, why, topic_id?}]
  bridges jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'draft',
  gen_status text not null default 'pending'
    check (gen_status in ('pending', 'generating', 'ready', 'failed')),
  gen_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.examples (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  position int not null default 0,
  title text not null check (length(title) between 1 and 200),
  code text not null check (length(code) <= 100000),
  runtime public.code_runtime not null default 'dart',
  origin text not null default 'slides' check (origin in ('slides', 'class_code', 'ai')),
  slides int[] not null default '{}',
  -- [{from, to, text}] line ranges (1-based) with an explanation each
  walkthrough jsonb not null default '[]'::jsonb,
  -- {question, choices[], answer, why} or null
  predict jsonb,
  stdin text not null default '',
  compile_ok boolean,
  compile_error text,
  original_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  position int not null default 0,
  kind public.exercise_kind not null,
  title text not null check (length(title) between 1 and 200),
  prompt text not null check (length(prompt) <= 20000),
  starter_code text not null default '' check (length(starter_code) <= 100000),
  runtime public.code_runtime not null default 'dart',
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  origin text not null default 'ai' check (origin in ('teacher', 'ai')),
  stdin text not null default '',
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- NO client policies, ever: solutions, hidden checks, expected output, hints.
create table public.exercise_secrets (
  exercise_id uuid primary key references public.exercises on delete cascade,
  solution text not null default '',
  check_code text not null default '',
  expected_output text,
  hints jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Keep the denormalized course_id honest.
create function private.lecture_child_course()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.course_id := (select l.course_id from public.lectures l where l.id = new.lecture_id);
  return new;
end $$;
create function private.topic_child_course()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.course_id := (select t.course_id from public.topics t where t.id = new.topic_id);
  return new;
end $$;
revoke all on function private.lecture_child_course(), private.topic_child_course() from public, anon, authenticated;

create trigger topics_course before insert or update of lecture_id, course_id on public.topics
  for each row execute function private.lecture_child_course();
create trigger lecture_files_course before insert or update of lecture_id, course_id on public.lecture_files
  for each row execute function private.lecture_child_course();
create trigger examples_course before insert or update of topic_id, course_id on public.examples
  for each row execute function private.topic_child_course();
create trigger exercises_course before insert or update of topic_id, course_id on public.exercises
  for each row execute function private.topic_child_course();

create trigger lectures_set_updated_at before update on public.lectures
  for each row execute function public.set_updated_at();
create trigger topics_set_updated_at before update on public.topics
  for each row execute function public.set_updated_at();
create trigger examples_set_updated_at before update on public.examples
  for each row execute function public.set_updated_at();
create trigger exercises_set_updated_at before update on public.exercises
  for each row execute function public.set_updated_at();

create function private.stamp_published()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger lectures_stamp_published before insert or update of status on public.lectures
  for each row execute function private.stamp_published();

create index lectures_course_id_idx on public.lectures (course_id, position);
create index lecture_files_lecture_id_idx on public.lecture_files (lecture_id);
create index lecture_files_course_id_idx on public.lecture_files (course_id);
create index topics_lecture_id_idx on public.topics (lecture_id, position);
create index topics_course_id_idx on public.topics (course_id);
create index examples_topic_id_idx on public.examples (topic_id, position);
create index examples_course_id_idx on public.examples (course_id);
create index exercises_topic_id_idx on public.exercises (topic_id, position);
create index exercises_course_id_idx on public.exercises (course_id);

-- A student sees a topic when they're enrolled and both the lecture and the
-- topic are published. The owner sees everything in their class.
create function private.can_view_topic(p_topic_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.topics t
    join public.lectures l on l.id = t.lecture_id
    join public.courses c on c.id = t.course_id
    where t.id = p_topic_id
      and (
        c.owner_id = auth.uid()
        or (
          t.status = 'published' and l.status = 'published'
          and exists (
            select 1 from public.enrollments e
            where e.course_id = c.id and e.user_id = auth.uid() and e.status = 'active'
          )
        )
      )
  );
$$;

create function private.can_view_lecture(p_lecture_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.lectures l
    join public.courses c on c.id = l.course_id
    where l.id = p_lecture_id
      and (
        c.owner_id = auth.uid()
        or (
          l.status = 'published'
          and exists (
            select 1 from public.enrollments e
            where e.course_id = c.id and e.user_id = auth.uid() and e.status = 'active'
          )
        )
      )
  );
$$;
revoke all on function private.can_view_topic(uuid), private.can_view_lecture(uuid) from public, anon;
grant execute on function private.can_view_topic(uuid), private.can_view_lecture(uuid) to authenticated;

alter table public.lectures enable row level security;
alter table public.lecture_slides enable row level security;
alter table public.lecture_files enable row level security;
alter table public.topics enable row level security;
alter table public.examples enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_secrets enable row level security;

grant select, insert, update, delete on public.lectures, public.lecture_slides, public.lecture_files,
  public.topics, public.examples, public.exercises to authenticated;

create policy lectures_select on public.lectures
  for select to authenticated using (private.can_view_lecture(id));
create policy lectures_write on public.lectures
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

create policy lecture_slides_select on public.lecture_slides
  for select to authenticated using (private.can_view_lecture(lecture_id));
create policy lecture_slides_write on public.lecture_slides
  for all to authenticated
  using (private.is_course_owner((select l.course_id from public.lectures l where l.id = lecture_id)))
  with check (private.is_course_owner((select l.course_id from public.lectures l where l.id = lecture_id)));

create policy lecture_files_owner on public.lecture_files
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

create policy topics_select on public.topics
  for select to authenticated using (private.can_view_topic(id));
create policy topics_write on public.topics
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

create policy examples_select on public.examples
  for select to authenticated using (private.can_view_topic(topic_id));
create policy examples_write on public.examples
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

create policy exercises_select on public.exercises
  for select to authenticated using (private.can_view_topic(topic_id));
create policy exercises_write on public.exercises
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

-- ============================================================================
-- 5. PRACTICE: attempts + progress (written only through RPCs)
-- ============================================================================

create table public.attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  exercise_id uuid not null references public.exercises on delete cascade,
  topic_id uuid not null references public.topics on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  passed boolean not null,
  code text check (length(code) <= 100000),
  summary text check (length(summary) <= 2000),
  created_at timestamptz not null default now()
);
create index attempts_user_topic_idx on public.attempts (user_id, topic_id);
create index attempts_exercise_id_idx on public.attempts (exercise_id);
create index attempts_topic_id_idx on public.attempts (topic_id);
create index attempts_course_created_idx on public.attempts (course_id, created_at);

create table public.topic_progress (
  user_id uuid not null references public.profiles on delete cascade,
  topic_id uuid not null references public.topics on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  level public.topic_level not null default 'learning',
  opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);
create index topic_progress_topic_id_idx on public.topic_progress (topic_id);
create index topic_progress_course_id_idx on public.topic_progress (course_id);

alter table public.attempts enable row level security;
alter table public.topic_progress enable row level security;
grant select on public.attempts, public.topic_progress to authenticated;

create policy attempts_select on public.attempts
  for select to authenticated using (user_id = auth.uid() or private.is_course_owner(course_id));
create policy topic_progress_select on public.topic_progress
  for select to authenticated using (user_id = auth.uid() or private.is_course_owner(course_id));

-- Opening a topic marks it "learning" (never downgrades "got it").
create function public.open_topic(p_topic_id uuid)
returns public.topic_level
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_course uuid;
  v_level public.topic_level;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not private.can_view_topic(p_topic_id) then
    raise exception 'topic not found' using errcode = 'P0002';
  end if;
  select t.course_id into v_course from public.topics t where t.id = p_topic_id;
  if private.is_course_owner(v_course) then
    return null;  -- teachers previewing their own class leave no progress
  end if;
  insert into public.topic_progress (user_id, topic_id, course_id)
  values (auth.uid(), p_topic_id, v_course)
  on conflict (user_id, topic_id) do update set updated_at = now()
  returning level into v_level;
  return v_level;
end;
$$;

-- A Check result from the run frame. Practice only: a determined student can
-- fake it, which only hurts their own progress view.
create function public.record_attempt(
  p_exercise_id uuid, p_passed boolean, p_code text, p_summary text
)
returns public.topic_level
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ex record;
  v_total int;
  v_passed int;
  v_level public.topic_level;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select e.id, e.topic_id, e.course_id into v_ex
  from public.exercises e where e.id = p_exercise_id;
  if not found or not private.can_view_topic(v_ex.topic_id) then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;
  if private.is_course_owner(v_ex.course_id) then
    return null;
  end if;
  if private.rate_limit_exceeded('attempt:' || v_uid::text, 600, 3600) then
    raise exception 'too many attempts' using errcode = 'RL429';
  end if;
  perform private.rate_limit_record('attempt:' || v_uid::text, 3600);

  insert into public.attempts (user_id, exercise_id, topic_id, course_id, passed, code, summary)
  values (v_uid, v_ex.id, v_ex.topic_id, v_ex.course_id, p_passed,
          left(p_code, 100000), left(p_summary, 2000));

  select count(*) into v_total
  from public.exercises e where e.topic_id = v_ex.topic_id and e.kind <> 'explain';
  select count(distinct a.exercise_id) into v_passed
  from public.attempts a join public.exercises e on e.id = a.exercise_id
  where a.user_id = v_uid and a.topic_id = v_ex.topic_id and a.passed and e.kind <> 'explain';

  v_level := case when v_total > 0 and v_passed >= least(2, v_total) then 'got_it' else 'learning' end;

  insert into public.topic_progress (user_id, topic_id, course_id, level)
  values (v_uid, v_ex.topic_id, v_ex.course_id, v_level)
  on conflict (user_id, topic_id) do update
    set level = case when public.topic_progress.level = 'got_it' then 'got_it'::public.topic_level
                     else excluded.level end,
        updated_at = now()
  returning level into v_level;
  return v_level;
end;
$$;
revoke all on function public.open_topic(uuid), public.record_attempt(uuid, boolean, text, text)
  from public, anon;
grant execute on function public.open_topic(uuid), public.record_attempt(uuid, boolean, text, text)
  to authenticated;

-- ============================================================================
-- 6. TUTOR LOG, FLAGS, EXAMS, PULSE
-- ============================================================================

-- Written by the server (service role) after the daily quota check.
create table public.tutor_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  topic_id uuid references public.topics on delete set null,
  exercise_id uuid references public.exercises on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (length(content) <= 20000),
  created_at timestamptz not null default now()
);
create index tutor_messages_user_created_idx on public.tutor_messages (user_id, created_at);
create index tutor_messages_course_created_idx on public.tutor_messages (course_id, created_at);
create index tutor_messages_topic_id_idx on public.tutor_messages (topic_id);
create index tutor_messages_exercise_id_idx on public.tutor_messages (exercise_id);

alter table public.tutor_messages enable row level security;
grant select on public.tutor_messages to authenticated;
create policy tutor_messages_select_own on public.tutor_messages
  for select to authenticated using (user_id = auth.uid());

-- What students asked, for the owner; usernames hidden when the class is anonymized.
create function public.tutor_questions(p_course_id uuid, p_since timestamptz default now() - interval '14 days')
returns table (id bigint, created_at timestamptz, topic_id uuid, exercise_id uuid,
               content text, student text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_anon boolean;
begin
  if not private.is_course_owner(p_course_id) then
    raise exception 'not the owner of this class' using errcode = '42501';
  end if;
  select c.anonymize_questions into v_anon from public.courses c where c.id = p_course_id;
  return query
    select m.id, m.created_at, m.topic_id, m.exercise_id, m.content,
           case when v_anon then null else p.username::text end
    from public.tutor_messages m join public.profiles p on p.id = m.user_id
    where m.course_id = p_course_id and m.role = 'user' and m.created_at >= p_since
    order by m.created_at desc
    limit 500;
end;
$$;
revoke all on function public.tutor_questions(uuid, timestamptz) from public, anon;
grant execute on function public.tutor_questions(uuid, timestamptz) to authenticated;

create table public.flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  topic_id uuid not null references public.topics on delete cascade,
  example_id uuid references public.examples on delete cascade,
  exercise_id uuid references public.exercises on delete cascade,
  note text not null check (length(note) between 1 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index flags_course_status_idx on public.flags (course_id, status);
create index flags_user_id_idx on public.flags (user_id);
create index flags_topic_id_idx on public.flags (topic_id);
create index flags_example_id_idx on public.flags (example_id);
create index flags_exercise_id_idx on public.flags (exercise_id);

alter table public.flags enable row level security;
grant select on public.flags to authenticated;
grant insert (user_id, course_id, topic_id, example_id, exercise_id, note) on public.flags to authenticated;
grant update (status, resolved_at) on public.flags to authenticated;
create policy flags_select on public.flags
  for select to authenticated using (user_id = auth.uid() or private.is_course_owner(course_id));
create policy flags_insert on public.flags
  for insert to authenticated with check (
    user_id = auth.uid()
    and private.can_view_topic(topic_id)
    and course_id = (select t.course_id from public.topics t where t.id = topic_id)
  );
create policy flags_resolve on public.flags
  for update to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  title text not null check (length(title) between 1 and 120),
  exam_date date,
  lecture_ids uuid[] not null default '{}',
  question_count int not null default 12 check (question_count between 3 and 40),
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exams_course_id_idx on public.exams (course_id);
create trigger exams_set_updated_at before update on public.exams
  for each row execute function public.set_updated_at();

alter table public.exams enable row level security;
grant select, insert, update, delete on public.exams to authenticated;
create policy exams_select on public.exams
  for select to authenticated using (
    private.is_course_owner(course_id)
    or (status = 'published' and private.can_view_course(course_id))
  );
create policy exams_write on public.exams
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  exam_id uuid not null references public.exams on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  total int not null check (total >= 0),
  correct int not null check (correct >= 0 and correct <= total),
  -- [{exercise_id, topic_id, passed}]
  results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index exam_attempts_user_exam_idx on public.exam_attempts (user_id, exam_id);
create index exam_attempts_exam_id_idx on public.exam_attempts (exam_id);
create index exam_attempts_course_id_idx on public.exam_attempts (course_id);

alter table public.exam_attempts enable row level security;
grant select on public.exam_attempts to authenticated;
create policy exam_attempts_select on public.exam_attempts
  for select to authenticated using (user_id = auth.uid() or private.is_course_owner(course_id));

create function public.record_exam_attempt(p_exam_id uuid, p_results jsonb)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_course uuid;
  v_total int;
  v_correct int;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select x.course_id into v_course from public.exams x
  where x.id = p_exam_id and x.status = 'published' and private.can_view_course(x.course_id);
  if not found then
    raise exception 'exam not found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) > 40 then
    raise exception 'bad results' using errcode = '22023';
  end if;
  select count(*), count(*) filter (where (r->>'passed')::boolean)
    into v_total, v_correct
  from jsonb_array_elements(p_results) r;
  insert into public.exam_attempts (user_id, exam_id, course_id, total, correct, results)
  values (v_uid, p_exam_id, v_course, v_total, v_correct, p_results)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.record_exam_attempt(uuid, jsonb) from public, anon;
grant execute on function public.record_exam_attempt(uuid, jsonb) to authenticated;

create table public.pulse_reports (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  period_start timestamptz not null,
  period_end timestamptz not null,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index pulse_reports_course_created_idx on public.pulse_reports (course_id, created_at);
alter table public.pulse_reports enable row level security;
grant select, insert, delete on public.pulse_reports to authenticated;
create policy pulse_reports_owner on public.pulse_reports
  for all to authenticated
  using (private.is_course_owner(course_id)) with check (private.is_course_owner(course_id));

-- ============================================================================
-- 7. STORAGE: course-materials/courses/<course_id>/… (owner only)
-- ============================================================================

create policy materials_owner_read on storage.objects
  for select to authenticated using (
    bucket_id = 'course-materials' and private.is_course_owner(private.material_course_id(name))
  );
create policy materials_owner_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'course-materials' and private.is_course_owner(private.material_course_id(name))
  );
create policy materials_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'course-materials' and private.is_course_owner(private.material_course_id(name)))
  with check (bucket_id = 'course-materials' and private.is_course_owner(private.material_course_id(name)));
create policy materials_owner_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'course-materials' and private.is_course_owner(private.material_course_id(name))
  );

-- ============================================================================
-- 8. PROFILE GUARD (no GitHub avatars any more; class wording)
-- ============================================================================

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if old.account_type = 'teacher'
     and new.account_type is distinct from old.account_type
     and exists (select 1 from public.courses c where c.owner_id = old.id and c.status <> 'archived')
  then
    raise exception 'account_type: archive your classes before leaving the teacher type'
      using errcode = '42501';
  end if;

  new.username_changed_at := old.username_changed_at;

  if new.display_name is distinct from old.display_name and length(new.display_name) > 60 then
    raise exception 'display_name: at most 60 characters' using errcode = '23514';
  end if;
  if new.institution is distinct from old.institution and length(new.institution) > 120 then
    raise exception 'institution: at most 120 characters' using errcode = '23514';
  end if;
  if new.timezone is distinct from old.timezone
     and not exists (select 1 from pg_catalog.pg_timezone_names t where t.name = new.timezone) then
    raise exception 'timezone: unknown time zone' using errcode = '23514';
  end if;
  if new.avatar_url is distinct from old.avatar_url and new.avatar_url is not null
     and not (
       new.avatar_url ~ ('^(https://[a-z0-9]+\.supabase\.co|http://127\.0\.0\.1:54321)/storage/v1/object/public/avatars/'
                         || new.id::text || '/[^/?#]+$')
       or new.avatar_url ~ '^https://lh3\.googleusercontent\.com/[^?#]*$'
     )
  then
    raise exception 'avatar_url: upload a photo instead of linking one' using errcode = '23514';
  end if;

  if new.username is distinct from old.username then
    if new.username is null then
      raise exception 'username: cannot be cleared' using errcode = '23514';
    end if;
    if private.is_reserved_username(new.username::text) then
      raise exception 'username: reserved' using errcode = '23514';
    end if;
    if old.username is not null then
      if old.username_changed_at is not null and old.username_changed_at > now() - interval '30 days' then
        raise exception 'username: can be changed once every 30 days' using errcode = '42501';
      end if;
      new.username_changed_at := now();
    end if;
  end if;

  if old.onboarded_at is not null and new.onboarded_at is distinct from old.onboarded_at then
    raise exception 'onboarded_at: cannot be changed once set' using errcode = '42501';
  end if;
  if new.onboarded_at is not null and new.account_type is null then
    raise exception 'onboarding needs an account type' using errcode = '23514';
  end if;

  return new;
end;
$$;
