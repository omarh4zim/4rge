-- R1 verifier findings (docs/verification/R1/REPORT.md). The earlier v2
-- migrations are applied on dev, so fixes go here instead of editing them.

-- 1. A removed student could self-update removed → left, then rejoin by code.
--    USING sees the old row: only an active enrollment can be left.
drop policy enrollments_leave on public.enrollments;
create policy enrollments_leave on public.enrollments
  for update to authenticated
  using (user_id = auth.uid() and status = 'active')
  with check (user_id = auth.uid() and status = 'left');

-- 2. No onboarded user without a username (doc 11), enforced in the DB.
alter table public.profiles add constraint profiles_onboarded_needs_username
  check (onboarded_at is null or username is not null);

-- 3a. Policy helpers move to a schema the Data API doesn't expose, so they
--     can't be called as RPCs (they are security definer and would reveal
--     whether private course/module/item ids exist). Policies reference
--     functions by OID and keep working; bodies that call other helpers by
--     name are recreated below.
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

alter function public.is_admin() set schema private;
alter function public.is_course_owner(uuid) set schema private;
alter function public.is_enrolled(uuid) set schema private;
alter function public.can_view_course(uuid) set schema private;
alter function public.module_course_id(uuid) set schema private;
alter function public.item_course_id(uuid) set schema private;
alter function public.can_view_item(uuid) set schema private;
alter function public.session_course_id(uuid) set schema private;
alter function public.material_course_id(text) set schema private;
alter function public.generate_join_code() set schema private;

create or replace function private.can_view_item(p_item_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.course_items i join public.course_modules m on m.id = i.module_id
    where i.id = p_item_id
      and private.can_view_course(m.course_id)
      and (
        private.is_course_owner(m.course_id)
        or (i.published and (m.release_at is null or m.release_at <= now()))
      )
  );
$$;

create or replace function public.rotate_join_code(p_course_id uuid)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_code text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.courses c
    where c.id = p_course_id and c.owner_id = auth.uid() and c.visibility = 'private'
  ) then
    raise exception 'not the owner of a private course' using errcode = '42501';
  end if;
  loop
    v_code := private.generate_join_code();
    exit when not exists (select 1 from public.courses c where c.join_code = v_code);
  end loop;
  update public.courses set join_code = v_code where id = p_course_id;
  return v_code;
end;
$$;

-- An item may only point at a quest its course owner wrote.
create function private.can_use_quest(p_quest_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.quests q where q.id = p_quest_id and q.author_id = auth.uid());
$$;

-- Teacher or admin: the only accounts that may create courses.
create function private.is_teacher()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (p.account_type = 'teacher' or p.is_admin)
  );
$$;

-- 3b. PUBLIC gets EXECUTE on every new function unless revoked globally.
alter default privileges for role postgres revoke execute on functions from public;
revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
revoke all on function public.handle_new_user(), public.guard_profile_update(), public.set_updated_at()
  from public, anon, authenticated;

-- 4. Courses: only teachers/admins create them; join codes come only from
--    rotate_join_code (8 chars); writes are owner-only; public still needs admin.
revoke insert on public.courses from authenticated;
grant insert (owner_id, slug, code_label, title, description, term, cover_color, visibility, status,
              join_code_enabled)
  on public.courses to authenticated;

drop policy courses_insert on public.courses;
create policy courses_insert on public.courses
  for insert to authenticated with check (
    owner_id = auth.uid()
    and private.is_teacher()
    and (visibility = 'private' or private.is_admin())
  );

drop policy courses_update on public.courses;
create policy courses_update on public.courses
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and (visibility = 'private' or private.is_admin()));

-- Going public drops the join code (public courses can't have one), so an
-- admin can flip their own private course without touching join_code.
create function public.clear_join_code_when_public()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.visibility = 'public' then
    new.join_code := null;
  end if;
  return new;
end;
$$;
revoke all on function public.clear_join_code_when_public() from public, anon, authenticated;
create trigger courses_clear_join_code_when_public before insert or update on public.courses
  for each row execute function public.clear_join_code_when_public();

-- 5. Items can't borrow another teacher's quest (and its secret tests).
drop policy items_write on public.course_items;
create policy items_write on public.course_items
  for all to authenticated
  using (private.is_course_owner(private.module_course_id(module_id)))
  with check (
    private.is_course_owner(private.module_course_id(module_id))
    and (quest_id is null or private.can_use_quest(quest_id))
  );
