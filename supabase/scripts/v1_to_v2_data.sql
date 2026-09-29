-- v1 → v2 data migration (docs/06-database.md §Migration from v1, R1.3).
--
-- Plain SQL, one DO block, so it runs the same through psql or the CLI.
-- Two placeholders are filled in at run time (never commit a filled copy):
--   __ADMIN_ID__  profile uuid that owns the public course (is_admin set by hand)
--   __COMMIT__    false = dry run, true = write
--
--   sed -e 's/__ADMIN_ID__/<uuid>/' -e 's/__COMMIT__/false/' supabase/scripts/v1_to_v2_data.sql > /tmp/run.sql
--   supabase db query --linked -f /tmp/run.sql     # or --local, or psql -f
--
-- Dry run: the block finishes by raising an error whose message is the JSON
-- report. The error rolls back everything the block did, whatever the client
-- or connection does, so a dry run can never write.
-- Commit: the block writes and raises the report as a NOTICE; read counts back after with a query.
-- Refuses to run twice (the public course slug must not exist yet).
-- Reads `legacy.*` and `public.profiles`; never deletes v1 data.
--
-- Mapping:
--   public course "Dart & Flutter Foundations" (owner = admin), modules = legacy.quests.module
--   CSC 311 (private, join code CSC311) with its own modules/items pointing at the same quests;
--     owner = the v1 CSC311 class's teacher, else admin (interim demo teacher)
--   other v1 classes → private draft courses owned by their teacher (else admin)
--   legacy.quests → quests (A→dart, B→flutter), test_code → quest_secrets (solution_code null)
--   role → account_type (teacher/admin → teacher, else student); onboarded_at if username
--   progress/submissions/xp → items of the course the user was in (v1 class → its course, else public)
--   total_xp and streaks are left exactly as they are.

do $$
declare
  v_admin uuid := '__ADMIN_ID__';
  v_commit boolean := __COMMIT__;
  v_tables text[] := array[
    'legacy.quests', 'legacy.classes', 'legacy.enrollments', 'legacy.class_members', 'legacy.quest_progress',
    'legacy.submissions', 'legacy.xp_events', 'legacy.user_achievements', 'legacy.teacher_invites',
    'public.profiles', 'public.courses', 'public.course_modules', 'public.course_items', 'public.quests',
    'public.quest_secrets', 'public.enrollments', 'public.item_progress', 'public.submissions',
    'public.xp_events', 'public.user_achievements'];
  v_before jsonb := '{}';
  v_after jsonb := '{}';
  v_n bigint;
  t text;
  v_public uuid;
  v_csc uuid;
  v_csc_class uuid;
  v_csc_owner uuid;
  v_bad_usernames int;
  v_report jsonb;
  r record;
begin
  if not exists (select 1 from public.profiles where id = v_admin) then
    raise exception 'admin id % has no profile', v_admin;
  end if;
  if exists (select 1 from public.courses where slug = 'dart-flutter-foundations') then
    raise exception 'already migrated: course dart-flutter-foundations exists';
  end if;

  foreach t in array v_tables loop
    execute format('select count(*) from %s', t) into v_n;
    v_before := v_before || jsonb_build_object(t, v_n);
  end loop;

  create temp table _course_map (class_id uuid, course_id uuid);  -- v1 class → v2 course (null class = public)
  create temp table _item_map (course_id uuid, quest_id uuid, item_id uuid);
  create temp table _user_course (user_id uuid primary key, course_id uuid);

  -- PROFILES ---------------------------------------------------------------
  update public.profiles set username = null
  where username is not null and username::text !~ '^[a-z][a-z0-9_]{2,19}$';
  get diagnostics v_bad_usernames = row_count;
  alter table public.profiles validate constraint profiles_username_check;

  update public.profiles set
    account_type = case when role::text in ('teacher', 'admin') then 'teacher'::public.account_type
                        else 'student'::public.account_type end,
    onboarded_at = case when username is not null then coalesce(onboarded_at, created_at, now()) end
  where account_type is null;

  -- QUESTS -----------------------------------------------------------------
  insert into public.quests (id, author_id, track, instructions_md, starter_code)
  select q.id, v_admin,
         case q.track when 'B' then 'flutter' else 'dart' end,
         coalesce(q.instructions_md, q.description, q.title),
         coalesce(q.starter_code, '')
  from legacy.quests q;

  insert into public.quest_secrets (quest_id, solution_code, test_code)
  select q.id, null, q.test_code from legacy.quests q where q.test_code is not null;

  -- COURSES ----------------------------------------------------------------
  insert into public.courses (owner_id, slug, title, description, visibility, status)
  values (v_admin, 'dart-flutter-foundations', 'Dart & Flutter Foundations',
          'Learn Dart and Flutter from zero, one real test-graded quest at a time.', 'public', 'published')
  returning id into v_public;
  insert into _course_map values (null, v_public);

  select c.id, c.teacher_id into v_csc_class, v_csc_owner
  from legacy.classes c where upper(btrim(c.join_code)) = 'CSC311' limit 1;
  if v_csc_owner is null or not exists (select 1 from public.profiles where id = v_csc_owner) then
    v_csc_owner := v_admin;
  end if;
  insert into public.courses (owner_id, slug, code_label, title, visibility, status, join_code)
  values (v_csc_owner, 'csc311', 'CSC 311', 'Mobile Application Programming', 'private', 'published', 'CSC311')
  returning id into v_csc;
  if v_csc_class is not null then
    insert into _course_map values (v_csc_class, v_csc);
  end if;

  for r in
    select c.id, c.name, c.join_code, c.teacher_id from legacy.classes c
    where c.id is distinct from v_csc_class
  loop
    insert into public.courses (owner_id, slug, title, visibility, status, join_code)
    values (
      case when exists (select 1 from public.profiles where id = r.teacher_id) then r.teacher_id else v_admin end,
      'class-' || left(r.id::text, 8),
      coalesce(nullif(btrim(r.name), ''), 'Untitled class'),
      'private', 'draft',
      case when r.join_code is null
             or exists (select 1 from public.courses where join_code = upper(btrim(r.join_code)))
           then null else upper(btrim(r.join_code)) end
    );
    insert into _course_map select r.id, id from public.courses where slug = 'class-' || left(r.id::text, 8);
  end loop;

  -- MODULES + ITEMS for the public course and CSC 311 (same quests) ---------
  for r in select unnest(array[v_public, v_csc]) as course_id loop
    insert into public.course_modules (course_id, title, position)
    select r.course_id, m.module, row_number() over (order by m.first_pos, m.module)
    from (
      select coalesce(nullif(btrim(q.module), ''), 'Unsorted') as module,
             min(coalesce(q.order_in_module, q.position)) as first_pos
      from legacy.quests q group by 1
    ) m;

    with ins as (
      insert into public.course_items (module_id, kind, title, position, published, xp, starter_code, quest_id)
      select cm.id, 'quest', q.title,
             row_number() over (partition by cm.id order by coalesce(q.order_in_module, q.position), q.slug),
             coalesce(q.published, false), q.xp, q.starter_code, q.id
      from legacy.quests q
      join public.course_modules cm
        on cm.course_id = r.course_id and cm.title = coalesce(nullif(btrim(q.module), ''), 'Unsorted')
      returning id, quest_id
    )
    insert into _item_map select r.course_id, quest_id, id from ins;
  end loop;

  -- ENROLLMENTS ------------------------------------------------------------
  insert into public.enrollments (user_id, course_id, enrolled_at)
  select distinct on (x.user_id, cm.course_id) x.user_id, cm.course_id, coalesce(x.at, now())
  from (
    select e.user_id, e.class_id, e.enrolled_at as at from legacy.enrollments e
    union all
    select m.student_id, m.class_id, m.joined_at from legacy.class_members m
  ) x
  join _course_map cm on cm.class_id is not distinct from x.class_id
  where exists (select 1 from public.profiles p where p.id = x.user_id)
  on conflict do nothing;

  -- Which course's items a user's v1 progress belongs to: their CSC 311 enrollment, else the public course.
  insert into _user_course
  select p.id, coalesce(
    (select e.course_id from public.enrollments e where e.user_id = p.id and e.course_id = v_csc),
    v_public)
  from public.profiles p;

  -- PROGRESS, SUBMISSIONS, XP, ACHIEVEMENTS --------------------------------
  insert into public.item_progress (user_id, item_id, status, draft_code, attempts, hints_used, completed_at)
  select qp.user_id, im.item_id,
         case qp.status::text when 'completed' then 'completed'::public.progress_status
                              when 'in_progress' then 'in_progress'::public.progress_status
                              else 'not_started'::public.progress_status end,
         qp.draft_code, coalesce(qp.attempts, 0), coalesce(qp.hints_used, 0), qp.completed_at
  from legacy.quest_progress qp
  join _user_course uc on uc.user_id = qp.user_id
  join _item_map im on im.course_id = uc.course_id and im.quest_id = qp.quest_id;

  insert into public.submissions (id, user_id, item_id, code, passed, results, duration_ms, created_at)
  select s.id, s.user_id, im.item_id, s.code, s.passed, s.results, s.duration_ms, coalesce(s.created_at, now())
  from legacy.submissions s
  join _user_course uc on uc.user_id = s.user_id
  join _item_map im on im.course_id = uc.course_id and im.quest_id = s.quest_id;

  -- Plain insert, not award_xp: totals already include these events.
  insert into public.xp_events (user_id, item_id, reason, amount, created_at)
  select x.user_id, im.item_id, x.reason, x.amount, coalesce(x.created_at, now())
  from legacy.xp_events x
  join _user_course uc on uc.user_id = x.user_id
  left join _item_map im on im.course_id = uc.course_id and im.quest_id = x.quest_id
  on conflict do nothing;

  insert into public.user_achievements (user_id, achievement_id, earned_at)
  select a.user_id, a.achievement_id, coalesce(a.earned_at, now())
  from legacy.user_achievements a
  where exists (select 1 from public.profiles p where p.id = a.user_id)
  on conflict do nothing;

  -- REPORT -----------------------------------------------------------------
  foreach t in array v_tables loop
    execute format('select count(*) from %s', t) into v_n;
    v_after := v_after || jsonb_build_object(t, v_n);
  end loop;

  v_report := jsonb_build_object(
    'mode', case when v_commit then 'COMMIT' else 'DRY RUN (rolled back)' end,
    'usernames_cleared', v_bad_usernames,
    'counts', (select jsonb_object_agg(k, jsonb_build_object('before', v_before->k, 'after', v_after->k))
               from unnest(v_tables) as k),
    'courses', (select jsonb_agg(jsonb_build_object(
                  'slug', c.slug, 'title', c.title, 'visibility', c.visibility, 'status', c.status,
                  'join_code', c.join_code, 'owned_by_admin', c.owner_id = v_admin,
                  'modules', (select count(*) from public.course_modules m where m.course_id = c.id),
                  'items', (select count(*) from public.course_items i
                              join public.course_modules m on m.id = i.module_id where m.course_id = c.id))
                  order by c.slug)
                from public.courses c),
    'quests_without_tests', (select coalesce(jsonb_agg(q.slug order by q.slug), '[]')
                             from legacy.quests q where q.test_code is null));

  drop table _course_map, _item_map, _user_course;

  if not v_commit then
    -- Raising here undoes every write above. The message is the report.
    raise exception 'V1V2_REPORT %', v_report::text;
  end if;
  raise notice 'V1V2_REPORT %', v_report::text;
end $$;
