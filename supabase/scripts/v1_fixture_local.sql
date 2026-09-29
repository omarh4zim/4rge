-- LOCAL ONLY. Synthetic v1 rows in the dev project's shape, so the v1→v2
-- data script can be rehearsed on `supabase db reset` output.
-- Mirrors dev's counts: 1 profile, 10 quests in 4 modules, 2 classes,
-- 2 teacher invites, plus a little progress/XP so every mapping path runs.
--   docker exec -i supabase_db_fluttercraft psql -U postgres -f - < supabase/scripts/v1_fixture_local.sql

\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email, aud, role, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', 'fixture.teacher@test.local', 'authenticated', 'authenticated',
        '{"full_name":"Fixture Teacher"}');
-- v1 shape: role + username set the way v1's handle_new_user did.
update public.profiles
set username = 'user_11111111', role = 'teacher', total_xp = 40, current_streak = 2
where id = '11111111-1111-1111-1111-111111111111';

insert into legacy.classes (id, teacher_id, name, join_code) values
  ('22222222-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'CSC 311: Mobile Application Programming', 'CSC311'),
  ('22222222-0000-0000-0000-000000000002', null, 'Sandbox class', 'TEST01');

insert into legacy.quests (id, slug, title, kind, difficulty, xp, position, content_hash, published,
                           starter_code, instructions_md, module, order_in_module, track, test_code)
select ('33333333-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid,
       'quest-' || n, 'Quest ' || n, 'dart_cli', 'easy', 20, n, 'h' || n, true,
       'void main() {}', '# Quest ' || n,
       case when n <= 3 then 'Dart Fundamentals & Functions'
            when n <= 5 then 'Collections & Data Structures'
            when n <= 8 then 'Object-Oriented Dart'
            else 'Flutter UI Engine' end,
       n,
       case when n <= 8 then 'A' else 'B' end,
       case when n = 10 then null else 'void main() { /* test ' || n || ' */ }' end
from generate_series(1, 10) as n;

insert into legacy.enrollments (user_id, class_id) values
  ('11111111-1111-1111-1111-111111111111', '22222222-0000-0000-0000-000000000001');
insert into legacy.quest_progress (user_id, quest_id, status, attempts, completed_at) values
  ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'completed', 2, now()),
  ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000002', 'unlocked', 0, null);
insert into legacy.xp_events (user_id, quest_id, reason, amount) values
  ('11111111-1111-1111-1111-111111111111', '33333333-0000-0000-0000-000000000001', 'quest_passed', 20),
  ('11111111-1111-1111-1111-111111111111', null, 'daily', 20);
insert into legacy.teacher_invites (token) values ('fixture-a'), ('fixture-b');

commit;
