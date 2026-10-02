-- R3: public profiles are opt-in (doc 04), default off.
--   Off: no /u/[username] page for others, not on the global leaderboard,
--   badges and activity hidden. The people you already share a class with
--   still see you: your teacher, your classmates in a private class, and the
--   owner of any course you're enrolled in (roster). Teachers of public
--   courses stay visible by name (they author public content).
-- (The v1 column of the same name was dropped in r3_drop_legacy; every dev
-- value was false, so nothing is lost by starting from the default.)

alter table public.profiles add column public_profile boolean not null default false;
grant update (public_profile) on public.profiles to authenticated;

-- The one window on other users' profiles. Owner-run (not security_invoker),
-- so the subqueries read past RLS; auth.uid() is the caller's.
create or replace view public.public_profiles with (security_barrier = true) as
  select pr.id, pr.username, pr.display_name, pr.avatar_url, pr.total_xp, pr.current_streak,
         pr.public_profile
  from public.profiles pr
  where pr.username is not null
    and pr.onboarded_at is not null
    and (
      pr.public_profile
      or pr.id = auth.uid()
      -- teacher of a public course
      or exists (select 1 from public.courses c
                 where c.owner_id = pr.id and c.visibility = 'public' and c.status = 'published')
      or (auth.uid() is not null and (
        -- my teacher
        exists (select 1 from public.enrollments e join public.courses c on c.id = e.course_id
                where c.owner_id = pr.id and e.user_id = auth.uid() and e.status = 'active')
        -- my student (roster)
        or exists (select 1 from public.enrollments e join public.courses c on c.id = e.course_id
                   where e.user_id = pr.id and c.owner_id = auth.uid())
        -- my classmate in a private class
        or exists (select 1 from public.enrollments a
                   join public.enrollments b on b.course_id = a.course_id
                   join public.courses c on c.id = a.course_id
                   where a.user_id = auth.uid() and a.status = 'active'
                     and b.user_id = pr.id and b.status = 'active'
                     and c.visibility = 'private')
      ))
    );
grant select on public.public_profiles to anon, authenticated;

-- Leaderboards: global boards list opted-in users only (plus the caller's own
-- row); course boards list the members the caller can see through the view.
-- is_public tells the UI whether a row may link to /u/[username].
drop function public.leaderboard(text, text, uuid, int);
create function public.leaderboard(
  p_scope text default 'global',
  p_period text default 'all',
  p_course_id uuid default null,
  p_limit int default 100
)
returns table (
  "rank" bigint, user_id uuid, username text, display_name text, avatar_url text,
  xp bigint, current_streak int, is_me boolean, is_public boolean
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
           (p.id = v_uid), p.public_profile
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
      where p.total_xp > 0 and (p.public_profile or p.id = v_uid)
    )
    select r.rnk, p.id, p.username::text, p.display_name, p.avatar_url, p.total_xp::bigint,
           p.current_streak, (p.id = v_uid), p.public_profile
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
      where p.public_profile or p.id = v_uid
    )
    select r.rnk, p.id, p.username::text, p.display_name, p.avatar_url, r.xp, p.current_streak,
           (p.id = v_uid), p.public_profile
    from ranked r join public.public_profiles p on p.id = r.user_id
    where r.rn <= v_limit or p.id = v_uid
    order by r.rn;
  end if;
end;
$$;

-- Profile extras: only for public profiles (or yourself).
create or replace function public.profile_badges(p_username text)
returns table (achievement_id text, earned_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select a.achievement_id, a.earned_at
  from public.user_achievements a
  join public.profiles p on p.id = a.user_id
  where p.username = p_username::extensions.citext
    and p.onboarded_at is not null
    and (p.public_profile or p.id = auth.uid())
  order by a.earned_at desc;
$$;

create or replace function public.profile_activity(p_username text)
returns table (day date, xp bigint)
language sql stable security definer set search_path = ''
as $$
  select (x.created_at at time zone pr.timezone)::date as day, sum(x.amount)::bigint
  from public.profiles pr
  join public.xp_events x on x.user_id = pr.id
  where pr.username = p_username::extensions.citext
    and pr.onboarded_at is not null
    and (pr.public_profile or pr.id = auth.uid())
    and x.created_at >= now() - interval '366 days'
  group by 1
  order by 1;
$$;

-- Username availability for onboarding: the view no longer lists everyone.
-- Names only, never ids; at most 10 per call; signed-in callers only.
create function public.usernames_taken(p_names text[])
returns setof text
language sql stable security definer set search_path = ''
as $$
  select p.username::text
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and p.username = any (
      select n::extensions.citext from unnest(p_names[1:10]) as n);
$$;

revoke all on function
  public.leaderboard(text, text, uuid, int), public.profile_badges(text),
  public.profile_activity(text), public.usernames_taken(text[])
  from public, anon, authenticated;
grant execute on function
  public.leaderboard(text, text, uuid, int), public.profile_badges(text),
  public.profile_activity(text)
  to anon, authenticated;
grant execute on function public.usernames_taken(text[]) to authenticated;
