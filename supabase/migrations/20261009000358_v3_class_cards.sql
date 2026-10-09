-- Class cards for "My classes" (student) and "Teaching" (teacher) in one call:
-- the teacher's public name (profiles are own-row only) plus progress counts.
-- Only classes the caller owns or is actively enrolled in.

create function public.my_classes()
returns table (
  id uuid,
  title text,
  code_label text,
  term text,
  status public.course_status,
  is_owner boolean,
  teacher_name text,
  topics_published int,
  topics_got_it int,
  topics_learning int,
  students int,
  joined_at timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select
    c.id, c.title, c.code_label, c.term, c.status,
    c.owner_id = auth.uid(),
    coalesce(p.display_name, p.username::text),
    (select count(*)::int from public.topics t join public.lectures l on l.id = t.lecture_id
      where t.course_id = c.id and t.status = 'published' and l.status = 'published'),
    (select count(*)::int from public.topic_progress tp
      where tp.course_id = c.id and tp.user_id = auth.uid() and tp.level = 'got_it'),
    (select count(*)::int from public.topic_progress tp
      where tp.course_id = c.id and tp.user_id = auth.uid() and tp.level = 'learning'),
    case when c.owner_id = auth.uid() then
      (select count(*)::int from public.enrollments e where e.course_id = c.id and e.status = 'active')
    end,
    (select e.enrolled_at from public.enrollments e where e.course_id = c.id and e.user_id = auth.uid())
  from public.courses c
  join public.profiles p on p.id = c.owner_id
  where auth.uid() is not null
    and (
      c.owner_id = auth.uid()
      or exists (
        select 1 from public.enrollments e
        where e.course_id = c.id and e.user_id = auth.uid() and e.status = 'active'
      )
    )
  order by c.created_at desc;
$$;
revoke all on function public.my_classes() from public, anon;
grant execute on function public.my_classes() to authenticated;
