-- Concept-only topics can reach "got it" (docs/06-database.md).
--
-- Before: got_it needed passed runnable (non-explain) exercises, so a topic
-- with only "Explain it" exercises, or none at all, stayed "learning" forever.
-- Now one rule, used by both open_topic and record_attempt:
--   runnable exercises  -> got_it when >= min(2, n) of them passed (unchanged)
--   only explain ones   -> got_it when every one has an answer (any feedback;
--                          feedback is not a grade, and it may be unavailable)
--   no exercises        -> got_it when opened

create function private.my_topic_level(p_topic_id uuid)
returns public.topic_level
language sql stable security definer set search_path = ''
as $$
  with ex as (
    select e.id, e.kind <> 'explain' as runnable
    from public.exercises e
    where e.topic_id = p_topic_id
  ),
  mine as (
    select a.exercise_id, bool_or(a.passed) as passed
    from public.attempts a
    where a.user_id = auth.uid() and a.topic_id = p_topic_id
    group by a.exercise_id
  ),
  n as (
    select
      count(*) filter (where ex.runnable) as runnable,
      count(*) filter (where ex.runnable and mine.passed) as runnable_passed,
      count(*) filter (where not ex.runnable) as explain,
      count(*) filter (where not ex.runnable and mine.exercise_id is not null) as explain_answered
    from ex left join mine on mine.exercise_id = ex.id
  )
  select case
    when n.runnable > 0 then
      case when n.runnable_passed >= least(2, n.runnable) then 'got_it' else 'learning' end
    when n.explain_answered >= n.explain then 'got_it'
    else 'learning'
  end::public.topic_level
  from n;
$$;
revoke all on function private.my_topic_level(uuid) from public, anon, authenticated;

-- Opening a topic marks it "learning", or "got it" when there is nothing to
-- practice (never downgrades "got it").
create or replace function public.open_topic(p_topic_id uuid)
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
  v_level := private.my_topic_level(p_topic_id);
  insert into public.topic_progress (user_id, topic_id, course_id, level)
  values (auth.uid(), p_topic_id, v_course, v_level)
  on conflict (user_id, topic_id) do update
    set level = case when public.topic_progress.level = 'got_it' then 'got_it'::public.topic_level
                     else excluded.level end,
        updated_at = now()
  returning level into v_level;
  return v_level;
end;
$$;

-- A Check result from the run frame. Practice only: a determined student can
-- fake it, which only hurts their own progress view.
create or replace function public.record_attempt(
  p_exercise_id uuid, p_passed boolean, p_code text, p_summary text
)
returns public.topic_level
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ex record;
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

  v_level := private.my_topic_level(v_ex.topic_id);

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
