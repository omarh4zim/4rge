-- Classes: creation, join codes, visibility, joining, roster (docs 06, 07).
begin;
\ir _fixtures.psql
select plan(24);

-- Creating classes -------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok(
  $$insert into public.courses (owner_id, title) values ('00000000-0000-0000-0000-000000000051', 'Mine')$$,
  '42501', null, 'a student cannot create a class');
reset role;

select tests.as_user('00000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$insert into public.courses (owner_id, title, join_code) values ('00000000-0000-0000-0000-00000000000b', 'Mine', 'AAAA2222')$$,
  '42501', null, 'a teacher cannot pick their own join code');
select throws_ok(
  $$insert into public.courses (owner_id, title) values ('00000000-0000-0000-0000-00000000000a', 'For A')$$,
  '42501', null, 'a teacher cannot create a class for someone else');
select lives_ok(
  $$insert into public.courses (owner_id, title) values ('00000000-0000-0000-0000-00000000000b', 'CSC 311')$$,
  'a teacher can create a class');
select matches(
  (select join_code from public.courses where title = 'CSC 311'),
  '^[A-HJKMNP-Z2-9]{8}$', 'the server assigns an 8-character join code');
select is((select status::text from public.courses where title = 'CSC 311'), 'published',
  'new classes are open by default');
select throws_ok(
  $$update public.courses set join_code = 'XXXX2222' where title = 'CSC 311'$$,
  '42501', null, 'the owner cannot set the join code directly');
select matches(public.rotate_join_code((select id from public.courses where title = 'CSC 311')),
  '^[A-HJKMNP-Z2-9]{8}$', 'the owner can rotate the join code');
select throws_ok(
  $$select public.rotate_join_code('00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'nobody else can rotate a class code');
update public.courses set title = 'hijacked' where id = '00000000-0000-0000-0000-0000000000c3';
reset role;
select is((select title from public.courses where id = '00000000-0000-0000-0000-0000000000c3'), 'A live',
  'a teacher cannot edit another teacher''s class');

-- Visibility -------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select id from public.courses order by id$$,
  $$values ('00000000-0000-0000-0000-0000000000c3'::uuid)$$,
  'a student lists only the classes they joined');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.courses)::int, 0, 'a stranger lists no classes');
reset role;
select tests.as_anon();
select is((select count(*) from public.courses)::int, 0, 'anon lists no classes');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.courses)::int, 3, 'the owner lists all their classes');
reset role;

-- Joining ----------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000057');
select results_eq($$select title from public.preview_course_by_code('bbbb2345')$$, $$values ('B live')$$,
  'preview by code (case-insensitive) shows the title');
select is((select count(*) from public.preview_course_by_code('DRAFT234'))::int, 0,
  'a draft class cannot be previewed');
select is((select count(*) from public.join_course_by_code('OFFF2345'))::int, 0,
  'a class with joining switched off cannot be joined');
select results_eq($$select title from public.join_course_by_code('BBBB2345')$$, $$values ('B live')$$,
  'joining by code works');
select is((select count(*) from public.courses)::int, 1, 'after joining, the class is visible');
update public.enrollments set status = 'left'
  where user_id = '00000000-0000-0000-0000-000000000057' and course_id = '00000000-0000-0000-0000-0000000000c5';
select is((select count(*) from public.courses)::int, 0, 'after leaving, the class is hidden again');
reset role;

update public.enrollments set status = 'removed'
  where user_id = '00000000-0000-0000-0000-000000000057' and course_id = '00000000-0000-0000-0000-0000000000c5';
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok($$select * from public.join_course_by_code('BBBB2345')$$, '42501', null,
  'a removed student cannot rejoin by code');
reset role;

-- Roster -----------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select results_eq($$select username from public.class_roster('00000000-0000-0000-0000-0000000000c3')$$,
  $$values ('student_one')$$, 'the owner sees the roster');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok($$select * from public.class_roster('00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'a student cannot read the roster');
select is((select count(*) from public.enrollments)::int, 1, 'a student sees only their own enrollment');
reset role;

select * from finish();
rollback;
