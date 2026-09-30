-- R2 · Auth & onboarding (docs 06, 07, 11).
--   1. Rate-limit store + helpers (login/signup/verify/forgot limits are
--      checked by server actions through public.check_rate_limit).
--   2. Join-code guessing limit enforced *inside* preview/join, because both
--      RPCs are callable straight from the browser via PostgREST: 10 failed
--      lookups / hour / user, one budget shared by both. Unknown or disabled
--      codes now return 0 rows instead of raising (a raise would roll back
--      the recorded attempt).
--   3. Username rules the client can't skip: reserved names, 30-day change
--      limit, username/onboarded_at can't be cleared, onboarding needs a type.

-- 1. RATE LIMITS --------------------------------------------------------------
create table private.rate_limit_hits (
  key text not null,
  hit_at timestamptz not null default now()
);
create index rate_limit_hits_key_hit_at on private.rate_limit_hits (key, hit_at);
create index rate_limit_hits_hit_at on private.rate_limit_hits (hit_at);  -- the 1-day sweep
alter table private.rate_limit_hits enable row level security;  -- no policies, no grants
revoke all on private.rate_limit_hits from public, anon, authenticated;

-- True when `key` already has >= p_max hits inside the window.
create function private.rate_limit_exceeded(p_key text, p_max int, p_window_seconds int)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select count(*) >= p_max
  from private.rate_limit_hits h
  where h.key = p_key and h.hit_at > now() - make_interval(secs => p_window_seconds);
$$;

-- Records one hit, prunes this key's expired rows, and sweeps everyone's
-- rows older than a day (they hold IPs; Privacy says "about a day").
create function private.rate_limit_record(p_key text, p_window_seconds int)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from private.rate_limit_hits h
  where h.key = p_key and h.hit_at <= now() - make_interval(secs => p_window_seconds);
  delete from private.rate_limit_hits h where h.hit_at < now() - interval '1 day';
  insert into private.rate_limit_hits (key) values (p_key);
end;
$$;

-- Server actions (service role only): consume one attempt. Returns false,
-- without recording, once the limit is reached.
create function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if p_key is null or p_max < 1 or p_window_seconds < 1 then
    raise exception 'invalid rate limit arguments' using errcode = '22023';
  end if;
  -- One attempt at a time per key, so parallel requests can't all slip
  -- under the limit (count-then-insert race).
  perform pg_advisory_xact_lock(hashtext(p_key));
  if private.rate_limit_exceeded(p_key, p_max, p_window_seconds) then
    return false;
  end if;
  perform private.rate_limit_record(p_key, p_window_seconds);
  return true;
end;
$$;

revoke all on function private.rate_limit_exceeded(text, int, int), private.rate_limit_record(text, int)
  from public, anon, authenticated;
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- 2. JOIN-CODE GUESSING LIMIT ------------------------------------------------
-- Error code RL429 = "too many attempts" (client shows a cool-down message).
create or replace function public.preview_course_by_code(p_code text)
returns table (title text, code_label text, teacher_name text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_key text;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  v_key := 'join:' || auth.uid()::text;
  -- PostgREST runs GET /rpc/* read-only: a wrong code couldn't be recorded
  -- (25006) while a right one still answered, i.e. an unlimited oracle.
  -- Refuse read-only calls up front, the same way for every code.
  if current_setting('transaction_read_only')::boolean then
    raise exception 'call this with POST' using errcode = '25006';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_key));
  if private.rate_limit_exceeded(v_key, 10, 3600) then
    raise exception 'too many attempts' using errcode = 'RL429';
  end if;

  return query
    select c.title, c.code_label, p.display_name
    from public.courses c join public.profiles p on p.id = c.owner_id
    where c.join_code = upper(btrim(p_code))
      and c.join_code_enabled
      and c.status = 'published'
      and c.visibility = 'private';
  if not found then
    perform private.rate_limit_record(v_key, 3600);
  end if;
end;
$$;

-- Idempotent. Re-joining after leaving reactivates; a removed student can't
-- rejoin by code. Unknown/disabled code → 0 rows (and one failed attempt).
create or replace function public.join_course_by_code(p_code text)
returns table (id uuid, slug text, title text)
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
  -- PostgREST runs GET /rpc/* read-only: a wrong code couldn't be recorded
  -- (25006) while a right one still answered, i.e. an unlimited oracle.
  -- Refuse read-only calls up front, the same way for every code.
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
    and c.status = 'published'
    and c.visibility = 'private';
  if not found then
    perform private.rate_limit_record(v_key, 3600);
    return;
  end if;

  select e.status into v_status from public.enrollments e
  where e.user_id = v_uid and e.course_id = v_course.id;

  if v_status = 'removed' then
    raise exception 'you were removed from this course; ask the teacher' using errcode = '42501';
  elsif v_status is null then
    insert into public.enrollments (user_id, course_id) values (v_uid, v_course.id)
    on conflict do nothing;
  elsif v_status = 'left' then
    update public.enrollments set status = 'active', enrolled_at = now()
    where user_id = v_uid and course_id = v_course.id;
  end if;

  return query select v_course.id, v_course.slug, v_course.title;
end;
$$;

revoke all on function public.preview_course_by_code(text), public.join_course_by_code(text)
  from public, anon, authenticated;
grant execute on function public.preview_course_by_code(text), public.join_course_by_code(text)
  to authenticated;

-- 3. USERNAME + ONBOARDING RULES ---------------------------------------------
create function private.is_reserved_username(p_username text)
returns boolean
language sql immutable set search_path = ''
as $$
  select lower(p_username) = any (array[
    'about', 'account', 'admin', 'administrator', 'api', 'app', 'auth', 'billing', 'callback',
    'changelog', 'course', 'courses', 'dashboard', 'dev', 'faculty', 'forge', 'help', 'leaderboard',
    'live', 'login', 'logout', 'mail', 'me', 'moderator', 'null', 'official', 'onboarding', 'privacy',
    'profile', 'quest', 'quests', 'reset', 'root', 'sandbox', 'security', 'settings', 'signup', 'staff',
    'student', 'support', 'system', 'teach', 'teacher', 'terms', 'undefined', 'verify', 'www'
  ]);
$$;
revoke all on function private.is_reserved_username(text) from public, anon;
-- The profile guard trigger runs as the caller. Harmless: immutable, and the
-- private schema isn't exposed by the Data API.
grant execute on function private.is_reserved_username(text) to authenticated;

-- Client roles only (the service role and SQL by hand are trusted).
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
    raise exception 'account_type: archive or transfer your courses before leaving the teacher type'
      using errcode = '42501';
  end if;

  -- The clock is server-owned.
  new.username_changed_at := old.username_changed_at;

  -- Free-text fields other users see: bounded, and avatars only from our own
  -- storage (the user's folder) or the OAuth providers' avatar hosts, so a
  -- profile can't point viewers' browsers at a tracking server.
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
       -- Supabase Storage (hosted project or the local stack), own folder only.
       -- Residual: any *.supabase.co project matches; CSP img-src (R9) pins ours.
       new.avatar_url ~ ('^(https://[a-z0-9]+\.supabase\.co|http://127\.0\.0\.1:54321)/storage/v1/object/public/avatars/'
                         || new.id::text || '/[^/?#]+$')
       or new.avatar_url ~ '^https://lh3\.googleusercontent\.com/[^?#]*$'
       or new.avatar_url ~ '^https://avatars\.githubusercontent\.com/[^#]*$'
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
    -- Picking the first username (onboarding) is free; later changes are
    -- limited to one per 30 days.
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
revoke all on function public.guard_profile_update() from public, anon, authenticated;
