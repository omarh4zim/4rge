-- R3: anon catalog, course outline, leaderboards, profile RPCs, complete_item.
begin;
\ir _fixtures.psql
select plan(58);

-- Fixture additions: XP for the student in c3 and a user without a username.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000f9', 'fresh@test.local', 'authenticated', 'authenticated');
insert into public.xp_events (user_id, item_id, reason, amount, created_at) values
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a1', 'quest_pass', 30, now()),
  ('00000000-0000-0000-0000-000000000057', null, 'legacy', 10, now() - interval '30 days');
update public.profiles set total_xp = 30 where id = '00000000-0000-0000-0000-000000000051';
update public.profiles set total_xp = 10 where id = '00000000-0000-0000-0000-000000000057';
insert into public.user_achievements (user_id, achievement_id) values
  ('00000000-0000-0000-0000-000000000051', 'first_pass');
-- Sections 1-6 test the public surface, so both learners opt in (section 7 covers the default).
update public.profiles set public_profile = true
  where id in ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-000000000057');
insert into public.course_items (id, module_id, kind, title, position, published, xp) values
  ('00000000-0000-0000-0000-0000000000a6', '00000000-0000-0000-0000-0000000000e1', 'lesson', 'Read me', 3, true, 2);

-- 1. Anon catalog ------------------------------------------------------------
select tests.as_anon();
select results_eq($$select slug from public.courses order by slug$$, $$values ('pub-live')$$,
  'anon sees only public + published courses');
select throws_ok($$select join_code from public.courses$$, '42501', null, 'anon cannot read join codes');
select throws_ok($$select id from public.course_items$$, '42501', null, 'anon cannot read items');
select throws_ok($$select user_id from public.enrollments$$, '42501', null, 'anon cannot read enrollments');
select throws_ok($$select id from public.course_modules$$, '42501', null, 'anon cannot read modules');
select throws_ok($$select id from public.profiles$$, '42501', null, 'anon cannot read profiles');
select ok((select count(*) from public.public_profiles where username = 'student_one') = 1,
  'anon can read public profiles');
select is((select count(*) from public.public_profiles where id = '00000000-0000-0000-0000-0000000000f9')::int, 0,
  'users without a username are not public');
reset role;
update public.profiles set username = 'half_done' where id = '00000000-0000-0000-0000-0000000000f9';
select tests.as_anon();
select is((select count(*) from public.public_profiles where username = 'half_done')::int, 0,
  'users who have not finished onboarding are not public');
select results_eq(
  $$select course_id from public.course_item_counts(array['00000000-0000-0000-0000-0000000000c1',
    '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000c2']::uuid[])$$,
  $$values ('00000000-0000-0000-0000-0000000000c1'::uuid)$$,
  'anon item counts cover public published courses only');
select throws_ok($$select * from public.course_outline('00000000-0000-0000-0000-0000000000c1')$$, '42501', null,
  'anon cannot call course_outline');
select throws_ok($$select * from public.complete_item('00000000-0000-0000-0000-000000000051',
  '00000000-0000-0000-0000-0000000000a6', 'lesson_read', 2)$$, '42501', null, 'anon cannot call complete_item');
reset role;

-- 2. Course outline ----------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select title, released from public.course_outline('00000000-0000-0000-0000-0000000000c3')$$,
  $$values ('Week 1', true), ('Week 9', false)$$,
  'a member sees released and unreleased modules');
select is((select count(*) from public.course_modules where course_id = '00000000-0000-0000-0000-0000000000c3')::int, 1,
  'the table itself still hides the unreleased module');
select is((select count(*) from public.course_outline('00000000-0000-0000-0000-0000000000c5'))::int, 0,
  'non-members get no outline for a private course');
select is((select count(*) from public.course_item_counts(array['00000000-0000-0000-0000-0000000000c5']::uuid[]))::int, 0,
  'non-members get no item count for a private course');
select results_eq($$select item_count from public.course_item_counts(array['00000000-0000-0000-0000-0000000000c3']::uuid[])$$,
  $$values (2)$$, 'counts exclude unpublished and unreleased items');
select throws_ok($$select * from public.complete_item('00000000-0000-0000-0000-000000000051',
  '00000000-0000-0000-0000-0000000000a6', 'lesson_read', 2)$$, '42501', null, 'users cannot call complete_item');
reset role;

-- 3. Leaderboards ------------------------------------------------------------
select tests.as_anon();
select results_eq($$select username, xp from public.leaderboard('global', 'all')$$,
  $$values ('student_one', 30::bigint), ('stranger', 10::bigint)$$, 'global all-time, highest first');
select results_eq($$select username, xp from public.leaderboard('global', 'week')$$,
  $$values ('student_one', 30::bigint)$$, 'weekly counts the last 7 days only');
select throws_ok($$select * from public.leaderboard('course', 'all', '00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'anon cannot read a course leaderboard');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok($$select * from public.leaderboard('course', 'all', '00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'non-members cannot read a private course leaderboard');
select is((select is_me from public.leaderboard('global', 'all') where username = 'stranger'), true,
  'the caller''s own row is flagged');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select username, xp from public.leaderboard('course', 'all', '00000000-0000-0000-0000-0000000000c3')$$,
  $$values ('student_one', 30::bigint)$$, 'members read their course leaderboard');
reset role;
update public.courses set leaderboard_hidden = true where id = '00000000-0000-0000-0000-0000000000c3';
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok($$select * from public.leaderboard('course', 'all', '00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'a hidden leaderboard is refused to students');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select * from public.leaderboard('course', 'all', '00000000-0000-0000-0000-0000000000c3')$$,
  'the owner still sees a hidden leaderboard');
reset role;

-- 4. Profile RPCs ------------------------------------------------------------
select tests.as_anon();
select results_eq($$select achievement_id from public.profile_badges('student_one')$$,
  $$values ('first_pass')$$, 'badges by username');
select results_eq($$select xp from public.profile_activity('student_one')$$,
  $$values (30::bigint)$$, 'activity sums XP per day');
reset role;

-- 5. complete_item -----------------------------------------------------------
select tests.as_service();
select is(public.complete_item('00000000-0000-0000-0000-000000000051',
  '00000000-0000-0000-0000-0000000000a6', 'lesson_read', 2), true, 'a member completes a lesson and gets XP');
select is(public.complete_item('00000000-0000-0000-0000-000000000051',
  '00000000-0000-0000-0000-0000000000a6', 'lesson_read', 2), false, 'completing again awards nothing');
select throws_ok($$select public.complete_item('00000000-0000-0000-0000-000000000057',
  '00000000-0000-0000-0000-0000000000a6', 'lesson_read', 2)$$, '42501', null, 'non-members cannot complete items');
reset role;

-- 6. Security review fixes -------------------------------------------------
select throws_ok($$update public.course_items set xp = 151 where id = '00000000-0000-0000-0000-0000000000a6'$$,
  '23514', null, 'item XP is capped at 150');
update public.course_modules set description = 'Spoiler: the exam answers' where id = '00000000-0000-0000-0000-0000000000e2';
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select description from public.course_outline('00000000-0000-0000-0000-0000000000c3') where title = 'Week 9'),
  null, 'unreleased module descriptions are hidden');
reset role;

-- Owner joining their own course: course comes back, no enrollment, no XP.
update public.courses set join_code = 'OWNR2345' where id = '00000000-0000-0000-0000-0000000000c3';
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select results_eq($$select slug from public.join_course_by_code('OWNR2345')$$, $$values ('a-live')$$,
  'the owner can use their own code');
reset role;
select is((select count(*) from public.enrollments
           where user_id = '00000000-0000-0000-0000-00000000000a')::int, 0, 'but is not enrolled as a student');
insert into public.enrollments (user_id, course_id) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c3');
select tests.as_service();
select throws_ok($$select public.complete_item('00000000-0000-0000-0000-00000000000a',
  '00000000-0000-0000-0000-0000000000a6', 'lesson_read', 2)$$, '42501', null, 'owners never earn XP in their own course');
reset role;

update public.courses set join_code = 'CSC311' where id = '00000000-0000-0000-0000-0000000000c5';
select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select slug from public.join_course_by_code('csc311')$$, $$values ('b-live')$$,
  'legacy 6-character codes join (case-insensitive)');
reset role;

-- Materials: readable only through a visible item (or by the owner).
insert into storage.objects (bucket_id, name) values
  ('course-materials', 'courses/00000000-0000-0000-0000-0000000000c3/week1.pdf'),
  ('course-materials', 'courses/00000000-0000-0000-0000-0000000000c3/week9-solutions.pdf');
insert into public.course_items (id, module_id, kind, title, position, published, material_path) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000e1', 'material', 'Slides', 4, true,
   'courses/00000000-0000-0000-0000-0000000000c3/week1.pdf'),
  ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000e2', 'material', 'Solutions', 2, true,
   'courses/00000000-0000-0000-0000-0000000000c3/week9-solutions.pdf');
select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select name from storage.objects where bucket_id = 'course-materials' order by name$$,
  $$values ('courses/00000000-0000-0000-0000-0000000000c3/week1.pdf')$$,
  'a member sees released material files only (not the unreleased module''s)');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from storage.objects where bucket_id = 'course-materials')::int, 0,
  'strangers see no material files');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from storage.objects where bucket_id = 'course-materials')::int, 2,
  'the owner sees all their files');
reset role;

-- 7. Public profiles are opt-in (doc 04) -----------------------------------
select is((select public_profile from public.profiles where id = '00000000-0000-0000-0000-0000000000f9'), false,
  'public profiles are off by default');
update public.profiles set public_profile = false
  where id in ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-000000000057');
-- stranger becomes student_one's classmate in a public course only.
insert into public.enrollments (user_id, course_id) values
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-000000000057', '00000000-0000-0000-0000-0000000000c1');

select tests.as_anon();
select is((select count(*) from public.public_profiles where username in ('student_one', 'stranger'))::int, 0,
  'anon cannot see private profiles');
select is((select count(*) from public.profile_badges('student_one'))::int, 0, 'private badges are hidden');
select is((select count(*) from public.profile_activity('student_one'))::int, 0, 'private activity is hidden');
select is((select count(*) from public.leaderboard('global', 'all'))::int, 0,
  'private users are off the global leaderboard');
select is((select count(*) from public.public_profiles where username = 'admin')::int, 1,
  'the teacher of a public course stays visible by name');
select throws_ok($$select * from public.usernames_taken(array['student_one'])$$, '42501', null,
  'anon cannot probe usernames');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.public_profiles where username = 'student_one')::int, 0,
  'sharing a public course does not reveal a private profile');
select results_eq($$select username from public.leaderboard('global', 'all')$$, $$values ('stranger')$$,
  'a private caller sees only their own row on the global board');
select results_eq($$select * from public.usernames_taken(array['student_one', 'stranger', 'nobody_here'])$$,
  $$values ('student_one')$$, 'usernames_taken reports other users'' names, not your own');
reset role;

insert into public.enrollments (user_id, course_id) values
  ('00000000-0000-0000-0000-000000000057', '00000000-0000-0000-0000-0000000000c3');
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.public_profiles where username = 'student_one')::int, 1,
  'classmates in a private class see each other');
select is((select count(*) from public.public_profiles where username = 'teacher_a')::int, 1,
  'students see their teacher');
select is((select count(*) from public.profile_badges('student_one'))::int, 0,
  'but a classmate''s badges stay private');
reset role;

select tests.as_user('00000000-0000-0000-0000-00000000000a');
select results_eq(
  $$select username, is_public from public.leaderboard('course', 'all', '00000000-0000-0000-0000-0000000000c3')
    where username in ('student_one', 'stranger') order by username$$,
  $$values ('stranger', false), ('student_one', false)$$,
  'the teacher sees every member on the course board, flagged private');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select achievement_id from public.profile_badges('student_one')$$, $$values ('first_pass')$$,
  'you always see your own badges');
select lives_ok($$update public.profiles set public_profile = true where id = auth.uid()$$,
  'users can opt in themselves');
reset role;

select tests.as_anon();
select is((select count(*) from public.public_profiles where username = 'student_one')::int, 1,
  'an opted-in profile is public');
select is((select is_public from public.leaderboard('global', 'all') where username = 'student_one'), true,
  'and back on the global board');
reset role;

select * from finish();
rollback;
