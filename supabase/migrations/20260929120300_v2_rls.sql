-- v2 access control (docs/06-database.md §Access rules, docs/07-security.md).
-- Two layers: table/column privileges decide WHAT a role may touch at all,
-- RLS policies decide WHICH rows. Default deny everywhere.

-- 1. Reset privileges -------------------------------------------------------
-- The v1 dump granted ALL on every table/function/sequence to anon and
-- authenticated, and set default privileges that do the same for new objects.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from public, anon, authenticated;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- 2. RLS on every table -----------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.quests               enable row level security;
alter table public.quest_secrets        enable row level security;
alter table public.courses              enable row level security;
alter table public.course_modules       enable row level security;
alter table public.course_items         enable row level security;
alter table public.quiz_secrets         enable row level security;
alter table public.enrollments          enable row level security;
alter table public.item_progress        enable row level security;
alter table public.submissions          enable row level security;
alter table public.xp_events            enable row level security;
alter table public.user_achievements    enable row level security;
alter table public.course_announcements enable row level security;
alter table public.live_sessions        enable row level security;
alter table public.live_snapshots       enable row level security;
alter table public.snippets             enable row level security;
alter table public.notifications        enable row level security;

-- 3. Helper functions (security definer so policies don't recurse through RLS)
create function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

create function public.is_course_owner(p_course_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.courses c where c.id = p_course_id and c.owner_id = auth.uid());
$$;

create function public.is_enrolled(p_course_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.enrollments e
    where e.course_id = p_course_id and e.user_id = auth.uid() and e.status = 'active'
  );
$$;

-- public + published, or owner, or actively enrolled
create function public.can_view_course(p_course_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course_id
      and (
        (c.visibility = 'public' and c.status = 'published')
        or c.owner_id = auth.uid()
        or exists (
          select 1 from public.enrollments e
          where e.course_id = c.id and e.user_id = auth.uid() and e.status = 'active'
        )
      )
  );
$$;

create function public.module_course_id(p_module_id uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.course_id from public.course_modules m where m.id = p_module_id;
$$;

create function public.item_course_id(p_item_id uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.course_id
  from public.course_items i join public.course_modules m on m.id = i.module_id
  where i.id = p_item_id;
$$;

-- Viewable = course viewable, and (owner, or published item in a released module).
create function public.can_view_item(p_item_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.course_items i join public.course_modules m on m.id = i.module_id
    where i.id = p_item_id
      and public.can_view_course(m.course_id)
      and (
        public.is_course_owner(m.course_id)
        or (i.published and (m.release_at is null or m.release_at <= now()))
      )
  );
$$;

create function public.session_course_id(p_session_id uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select s.course_id from public.live_sessions s where s.id = p_session_id;
$$;

grant execute on function
  public.is_admin(), public.is_course_owner(uuid), public.is_enrolled(uuid),
  public.can_view_course(uuid), public.module_course_id(uuid), public.item_course_id(uuid),
  public.can_view_item(uuid), public.session_course_id(uuid)
to authenticated;

-- 4. Profiles ---------------------------------------------------------------
-- Own row only. Privileged columns (is_admin, total_xp, streaks) are simply
-- not in the column grant, so a client UPDATE of them fails with 42501.
grant select on public.profiles to authenticated;
grant update (username, display_name, avatar_url, account_type, institution, timezone,
              onboarded_at, username_changed_at)
  on public.profiles to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- account_type is self-selected (docs 00/07) and grants power only over the
-- user's own courses. A teacher can't switch away while owning courses.
create function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and old.account_type = 'teacher'
     and new.account_type is distinct from old.account_type
     and exists (select 1 from public.courses c where c.owner_id = old.id and c.status <> 'archived')
  then
    raise exception 'account_type: archive or transfer your courses before leaving the teacher type'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_update before update on public.profiles
  for each row execute function public.guard_profile_update();

grant select on public.public_profiles to authenticated;

-- 5. Quests + secrets -------------------------------------------------------
grant select on public.quests to authenticated;
grant insert (author_id, track, instructions_md, starter_code, visible_checks) on public.quests to authenticated;
grant update (track, instructions_md, starter_code, visible_checks) on public.quests to authenticated;
grant delete on public.quests to authenticated;

create policy quests_select on public.quests
  for select to authenticated using (
    author_id = auth.uid()
    or exists (select 1 from public.course_items i where i.quest_id = quests.id and public.can_view_item(i.id))
  );
create policy quests_insert on public.quests
  for insert to authenticated with check (author_id = auth.uid());
create policy quests_update on public.quests
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy quests_delete on public.quests
  for delete to authenticated using (author_id = auth.uid());

-- quest_secrets / quiz_secrets: RLS on, no policies, no grants. Service role only.

-- 6. Courses, modules, items -----------------------------------------------
grant select, insert, delete on public.courses to authenticated;
grant update (slug, code_label, title, description, term, cover_color, visibility, status,
              join_code_enabled)
  on public.courses to authenticated;  -- join_code only via rotate_join_code()

create policy courses_select on public.courses
  for select to authenticated using (public.can_view_course(id));
create policy courses_insert on public.courses
  for insert to authenticated with check (
    owner_id = auth.uid() and (visibility = 'private' or public.is_admin())
  );
create policy courses_update on public.courses
  for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check ((owner_id = auth.uid() and visibility = 'private') or public.is_admin());
create policy courses_delete on public.courses
  for delete to authenticated using (owner_id = auth.uid());

grant select, insert, update, delete on public.course_modules to authenticated;
create policy modules_select on public.course_modules
  for select to authenticated using (
    public.can_view_course(course_id)
    and (public.is_course_owner(course_id) or release_at is null or release_at <= now())
  );
create policy modules_write on public.course_modules
  for all to authenticated
  using (public.is_course_owner(course_id))
  with check (public.is_course_owner(course_id));

grant select, insert, update, delete on public.course_items to authenticated;
create policy items_select on public.course_items
  for select to authenticated using (public.can_view_item(id));
create policy items_write on public.course_items
  for all to authenticated
  using (public.is_course_owner(public.module_course_id(module_id)))
  with check (public.is_course_owner(public.module_course_id(module_id)));

-- 7. Enrollment & progress --------------------------------------------------
-- No INSERT grant: joining happens only through join_course_by_code / enroll_public.
grant select on public.enrollments to authenticated;
grant update (status) on public.enrollments to authenticated;

create policy enrollments_select on public.enrollments
  for select to authenticated using (user_id = auth.uid() or public.is_course_owner(course_id));
create policy enrollments_leave on public.enrollments
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and status = 'left');
create policy enrollments_remove on public.enrollments
  for update to authenticated
  using (public.is_course_owner(course_id))
  with check (public.is_course_owner(course_id) and status = 'removed');

-- Clients may save drafts and count hints; status/attempts/completed_at are server-only.
grant select on public.item_progress to authenticated;
grant insert (user_id, item_id, draft_code, hints_used) on public.item_progress to authenticated;
grant update (draft_code, hints_used) on public.item_progress to authenticated;

create policy progress_select on public.item_progress
  for select to authenticated using (
    user_id = auth.uid() or public.is_course_owner(public.item_course_id(item_id))
  );
create policy progress_insert_own on public.item_progress
  for insert to authenticated with check (user_id = auth.uid() and public.can_view_item(item_id));
create policy progress_update_own on public.item_progress
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Submissions and XP: read own (or course owner for their items); writes are service role only.
grant select on public.submissions to authenticated;
create policy submissions_select on public.submissions
  for select to authenticated using (
    user_id = auth.uid() or public.is_course_owner(public.item_course_id(item_id))
  );

grant select on public.xp_events to authenticated;
create policy xp_events_select on public.xp_events
  for select to authenticated using (
    user_id = auth.uid()
    or (item_id is not null and public.is_course_owner(public.item_course_id(item_id)))
  );

grant select on public.user_achievements to authenticated;
create policy achievements_select_own on public.user_achievements
  for select to authenticated using (user_id = auth.uid());

-- 8. Teaching ---------------------------------------------------------------
grant select, insert, update, delete on public.course_announcements to authenticated;
create policy announcements_select on public.course_announcements
  for select to authenticated using (public.is_enrolled(course_id) or public.is_course_owner(course_id));
create policy announcements_write on public.course_announcements
  for all to authenticated
  using (public.is_course_owner(course_id))
  with check (public.is_course_owner(course_id) and author_id = auth.uid());

grant select, insert, update, delete on public.live_sessions to authenticated;
create policy live_sessions_select on public.live_sessions
  for select to authenticated using (public.is_enrolled(course_id) or public.is_course_owner(course_id));
create policy live_sessions_write on public.live_sessions
  for all to authenticated
  using (host_id = auth.uid() and public.is_course_owner(course_id))
  with check (host_id = auth.uid() and public.is_course_owner(course_id));

grant select, insert, update, delete on public.live_snapshots to authenticated;
grant usage on sequence public.live_snapshots_id_seq to authenticated;
create policy live_snapshots_select on public.live_snapshots
  for select to authenticated using (
    public.is_enrolled(public.session_course_id(session_id))
    or public.is_course_owner(public.session_course_id(session_id))
  );
create policy live_snapshots_write on public.live_snapshots
  for all to authenticated
  using (exists (select 1 from public.live_sessions s where s.id = session_id and s.host_id = auth.uid()))
  with check (exists (select 1 from public.live_sessions s where s.id = session_id and s.host_id = auth.uid()));

-- 9. Snippets (public ones are readable by anyone, incl. signed-out /s/[slug])
grant select on public.snippets to anon;
grant select, insert, update, delete on public.snippets to authenticated;
create policy snippets_select_public on public.snippets
  for select to anon, authenticated using (is_public);
create policy snippets_select_own on public.snippets
  for select to authenticated using (owner_id = auth.uid());
create policy snippets_write_own on public.snippets
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- 10. Notifications: read own, mark read. Created by the service role / triggers.
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_select_own on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy notifications_mark_read on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
