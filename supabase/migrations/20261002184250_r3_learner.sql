-- R3: learner experience (docs 05, 06, 04).
--   1. Signed-out visitors read the public catalog and public profiles (doc 11:
--      /courses and /u/* are public). Only public + published courses.
--   2. Course leaderboards can be hidden by the teacher (doc 04; toggle in R6).
--   3. Read-only RPCs for the path outline, leaderboards and profile pages.
--   4. complete_item(): the one server-side path that marks lesson/quiz items
--      done and awards their XP (service role only).

-- 1. Anon catalog ------------------------------------------------------------
-- Column grant: anon never sees join codes (public courses have none anyway)
-- or the code-enabled flag.
grant select (id, owner_id, slug, code_label, title, description, term, cover_color,
              visibility, status, created_at, updated_at)
  on public.courses to anon;
create policy courses_select_anon on public.courses
  for select to anon using (visibility = 'public' and status = 'published');

-- Only onboarded users are public. The view stays
-- security_barrier and owner-run: it is the one window on other profiles.
create or replace view public.public_profiles with (security_barrier = true) as
  select id, username, display_name, avatar_url, total_xp, current_streak
  from public.profiles
  where username is not null and onboarded_at is not null;
grant select on public.public_profiles to anon, authenticated;

-- 2. Hideable course leaderboards -----------------------------------------
alter table public.courses add column leaderboard_hidden boolean not null default false;
grant update (leaderboard_hidden) on public.courses to authenticated;  -- owner via courses_update
grant select (leaderboard_hidden) on public.courses to anon;

create index if not exists xp_events_created_at_idx on public.xp_events (created_at);
create index if not exists xp_events_item_id_idx on public.xp_events (item_id);
create index if not exists course_items_module_id_idx on public.course_items (module_id);
create index if not exists course_modules_course_id_idx on public.course_modules (course_id);
create index if not exists enrollments_course_id_idx on public.enrollments (course_id);

-- 3a. Course outline: every module, including unreleased ones (title + date
--     only, never their items), for anyone who may view the course.
create function public.course_outline(p_course_id uuid)
returns table (id uuid, title text, description text, "position" int, release_at timestamptz, released boolean)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.title,
         case when m.release_at is null or m.release_at <= now() then m.description end,
         m.position, m.release_at,
         (m.release_at is null or m.release_at <= now()) as released
  from public.course_modules m
  where m.course_id = p_course_id
    and auth.uid() is not null
    and private.can_view_course(p_course_id)
  order by m.position, m.id;
$$;

-- 3b. Item counts for course cards (published, released items only). Anon
--     callers take a branch that never touches the private helpers (anon has
--     no access to the private schema).
create function public.course_item_counts(p_course_ids uuid[])
returns table (course_id uuid, item_count int)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_anon boolean := auth.uid() is null;
begin
  return query
  select c.id, count(i.id)::int
  from public.courses c
  left join public.course_modules m
    on m.course_id = c.id and (m.release_at is null or m.release_at <= now())
  left join public.course_items i on i.module_id = m.id and i.published
  where c.id = any (p_course_ids)
    and case
      when v_anon then c.visibility = 'public' and c.status = 'published'
      else private.can_view_course(c.id)
    end
  group by c.id;
end;
$$;

-- 3c. Leaderboards. Global: anyone. Course: owner or active member, and only
--     when the teacher hasn't hidden it. Public profile fields only. Returns
--     the top p_limit plus the caller's own row (is_me) if outside it.
create function public.leaderboard(
  p_scope text default 'global',
  p_period text default 'all',
  p_course_id uuid default null,
  p_limit int default 100
)
returns table (
  "rank" bigint, user_id uuid, username text, display_name text, avatar_url text,
  xp bigint, current_streak int, is_me boolean
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_since timestamptz := case p_period when 'week' then now() - interval '7 days' end;
  v_limit int := least(greatest(coalesce(p_limit, 100), 1), 100);
begin
  if p_scope not in ('global', 'course') or p_period not in ('all', 'week') then
    raise exception 'bad leaderboard scope or period' using errcode = '22023';
  end if;

  if p_scope = 'course' then
    if v_uid is null or p_course_id is null or not exists (
      select 1 from public.courses c
      where c.id = p_course_id
        and (
          c.owner_id = v_uid
          or (not c.leaderboard_hidden and exists (
            select 1 from public.enrollments e
            where e.course_id = c.id and e.user_id = v_uid and e.status = 'active'))
        )
    ) then
      raise exception 'leaderboard not available' using errcode = '42501';
    end if;

    return query
    with scores as (
      select e.user_id, coalesce(sum(x.amount), 0)::bigint as xp
      from public.enrollments e
      left join public.xp_events x
        on x.user_id = e.user_id
       and (v_since is null or x.created_at >= v_since)
       and x.item_id in (
         select i.id from public.course_items i
         join public.course_modules m on m.id = i.module_id
         where m.course_id = p_course_id)
      where e.course_id = p_course_id and e.status = 'active'
      group by e.user_id
    ), ranked as (
      select rank() over (order by s.xp desc) as rnk, s.user_id, s.xp,
             row_number() over (order by s.xp desc, p.username) as rn
      from scores s join public.public_profiles p on p.id = s.user_id
    )
    select r.rnk, p.id, p.username::text, p.display_name, p.avatar_url, r.xp, p.current_streak,
           (p.id = v_uid)
    from ranked r join public.public_profiles p on p.id = r.user_id
    where r.rn <= v_limit or p.id = v_uid
    order by r.rn;
    return;
  end if;

  if v_since is null then
    return query
    with ranked as (
      select rank() over (order by p.total_xp desc) as rnk, p.id,
             row_number() over (order by p.total_xp desc, p.username) as rn
      from public.public_profiles p
      where p.total_xp > 0
    )
    select r.rnk, p.id, p.username::text, p.display_name, p.avatar_url, p.total_xp::bigint,
           p.current_streak, (p.id = v_uid)
    from ranked r join public.public_profiles p on p.id = r.id
    where r.rn <= v_limit or p.id = v_uid
    order by r.rn;
  else
    return query
    with scores as (
      select x.user_id, sum(x.amount)::bigint as xp
      from public.xp_events x
      where x.created_at >= v_since
      group by x.user_id
      having sum(x.amount) > 0
    ), ranked as (
      select rank() over (order by s.xp desc) as rnk, s.user_id, s.xp,
             row_number() over (order by s.xp desc, p.username) as rn
      from scores s join public.public_profiles p on p.id = s.user_id
    )
    select r.rnk, p.id, p.username::text, p.display_name, p.avatar_url, r.xp, p.current_streak,
           (p.id = v_uid)
    from ranked r join public.public_profiles p on p.id = r.user_id
    where r.rn <= v_limit or p.id = v_uid
    order by r.rn;
  end if;
end;
$$;

-- 3d. Public profile extras: earned badges and a daily XP count (heatmap).
create function public.profile_badges(p_username text)
returns table (achievement_id text, earned_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select a.achievement_id, a.earned_at
  from public.user_achievements a
  join public.public_profiles p on p.id = a.user_id
  where p.username = p_username::extensions.citext
  order by a.earned_at desc;
$$;

create function public.profile_activity(p_username text)
returns table (day date, xp bigint)
language sql stable security definer set search_path = ''
as $$
  select (x.created_at at time zone pr.timezone)::date as day, sum(x.amount)::bigint
  from public.profiles pr
  join public.xp_events x on x.user_id = pr.id
  where pr.username = p_username::extensions.citext
    and pr.onboarded_at is not null
    and x.created_at >= now() - interval '366 days'
  group by 1
  order by 1;
$$;

-- 4. Completing lesson / quiz items (service role only; called by the server
--    routes after their own checks). The user must be an active member of the
--    course (or its owner) and the item must be visible: published, released.
--    Idempotent; returns whether XP was newly awarded.
create function public.complete_item(p_user_id uuid, p_item_id uuid, p_reason text, p_xp int)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_course uuid;
begin
  if p_reason not in ('lesson_read', 'quiz_pass') then
    raise exception 'complete_item only handles lesson_read and quiz_pass' using errcode = '22023';
  end if;

  select m.course_id into v_course
  from public.course_items i
  join public.course_modules m on m.id = i.module_id
  join public.courses c on c.id = m.course_id
  where i.id = p_item_id
    and i.published
    and (m.release_at is null or m.release_at <= now())
    and c.status = 'published'
    and i.kind = case p_reason when 'lesson_read' then 'lesson'::public.item_kind
                               else 'quiz'::public.item_kind end;
  if v_course is null then
    raise exception 'item not available' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.enrollments e
    where e.user_id = p_user_id and e.course_id = v_course and e.status = 'active'
  ) or exists (
    select 1 from public.courses c where c.id = v_course and c.owner_id = p_user_id
  ) then
    -- Owners never earn XP in their own course (doc 07: a self-selected
    -- teacher gets nothing outside their own courses, incl. free XP).
    raise exception 'not enrolled' using errcode = '42501';
  end if;

  insert into public.item_progress (user_id, item_id, status, attempts, completed_at)
  values (p_user_id, p_item_id, 'completed', 1, now())
  on conflict (user_id, item_id) do update
    set status = 'completed',
        attempts = public.item_progress.attempts + 1,
        completed_at = coalesce(public.item_progress.completed_at, now());

  return public.award_xp(p_user_id, p_item_id, p_reason, least(greatest(coalesce(p_xp, 0), 0), 150));
end;
$$;

-- Grants -------------------------------------------------------------------
revoke all on function
  public.course_outline(uuid), public.course_item_counts(uuid[]),
  public.leaderboard(text, text, uuid, int), public.profile_badges(text),
  public.profile_activity(text), public.complete_item(uuid, uuid, text, int)
  from public, anon, authenticated;
grant execute on function public.course_outline(uuid) to authenticated;
grant execute on function
  public.course_item_counts(uuid[]), public.leaderboard(text, text, uuid, int),
  public.profile_badges(text), public.profile_activity(text)
  to anon, authenticated;
grant execute on function public.complete_item(uuid, uuid, text, int) to service_role;


-- 5. Security review fixes (R3) ---------------------------------------------
-- 5a. XP per item is bounded (doc 04: Boss 100 + at most +50% bonus = 150), so
--     a teacher can't mint arbitrary XP (or overflow total_xp) via their items.
alter table public.course_items
  add constraint course_items_xp_range check (xp between 0 and 150);

-- 5b. An owner "joining" their own course gets the course back but no
--     enrollment (no student row, no XP path). Otherwise unchanged from R2.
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

  if v_course.owner_id <> v_uid then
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
  end if;

  return query select v_course.id, v_course.slug, v_course.title;
end;
$$;
revoke all on function public.join_course_by_code(text) from public, anon;
grant execute on function public.join_course_by_code(text) to authenticated;

-- 5c. Course materials follow item visibility, not just course visibility:
--     a file is readable by the owner, or when a visible (published,
--     released) material item points at it. No listing of other files.
drop policy materials_read on storage.objects;
create policy materials_read on storage.objects
  for select to authenticated using (
    bucket_id = 'course-materials'
    and (
      private.is_course_owner(private.material_course_id(name))
      or exists (
        select 1 from public.course_items i
        where i.material_path = name and private.can_view_item(i.id)
      )
    )
  );
