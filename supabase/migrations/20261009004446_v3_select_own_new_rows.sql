-- INSERT ... RETURNING checks the SELECT policy against the new row. The
-- visibility helpers are STABLE security-definer functions that look the row
-- up by id, and a function's snapshot can't see a row inserted by the same
-- statement, so an owner creating a class/lecture/topic was refused.
-- Check ownership on the row's own columns first; the helpers still decide
-- for everyone else.

drop policy courses_select on public.courses;
create policy courses_select on public.courses
  for select to authenticated
  using (owner_id = auth.uid() or private.can_view_course(id));

drop policy lectures_select on public.lectures;
create policy lectures_select on public.lectures
  for select to authenticated
  using (private.is_course_owner(course_id) or private.can_view_lecture(id));

drop policy topics_select on public.topics;
create policy topics_select on public.topics
  for select to authenticated
  using (private.is_course_owner(course_id) or private.can_view_topic(id));
