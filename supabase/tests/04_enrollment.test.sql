-- R0 hole: joining any class without a code. Only join_course_by_code /
-- enroll_public create enrollments.
begin;
\ir _fixtures.psql
select plan(21);

select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok(
  $$insert into public.enrollments (user_id, course_id) values ('00000000-0000-0000-0000-000000000057', '00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'direct insert into enrollments is denied');
select throws_ok($$select * from public.join_course_by_code('WRONG999')$$, 'P0002', null, 'wrong code is rejected');
select throws_ok($$select * from public.join_course_by_code('DRAFT234')$$, 'P0002', null, 'code of a draft course is rejected');
select throws_ok($$select * from public.join_course_by_code('OFFF2345')$$, 'P0002', null, 'disabled code is rejected');
select results_eq($$select title, teacher_name from public.preview_course_by_code(' abcd2345 ')$$,
  $$values ('A live'::text, 'Teacher A'::text)$$, 'preview shows title + teacher only (code normalized)');
select results_eq($$select slug from public.join_course_by_code(' abcd2345 ')$$, $$values ('a-live')$$,
  'correct code joins (trimmed, case-insensitive)');
select results_eq($$select slug from public.join_course_by_code('ABCD2345')$$, $$values ('a-live')$$,
  'joining again is idempotent');
select is((select count(*) from public.enrollments where user_id = '00000000-0000-0000-0000-000000000057')::int, 1,
  'exactly one enrollment row');

-- Leave, then try to self-reactivate without the RPC.
select lives_ok(
  $$update public.enrollments set status = 'left' where user_id = '00000000-0000-0000-0000-000000000057' and course_id = '00000000-0000-0000-0000-0000000000c3'$$,
  'student can leave');
do $$ begin  -- denied either by 0 rows (USING) or by 42501 (WITH CHECK); both leave the row as is
  update public.enrollments set status = 'active' where user_id = '00000000-0000-0000-0000-000000000057' and course_id = '00000000-0000-0000-0000-0000000000c3';
exception when insufficient_privilege then null; end $$;
select is((select status from public.enrollments where user_id = '00000000-0000-0000-0000-000000000057' and course_id = '00000000-0000-0000-0000-0000000000c3'),
  'left', 'student cannot re-activate by update (row stays left)');
select throws_ok(
  $$update public.enrollments set course_id = '00000000-0000-0000-0000-0000000000c5' where user_id = '00000000-0000-0000-0000-000000000057'$$,
  '42501', null, 'student cannot move an enrollment to another course');

select throws_ok($$select public.enroll_public('00000000-0000-0000-0000-0000000000c5')$$, 'P0002', null,
  'enroll_public refuses a private course');
select throws_ok($$select public.enroll_public('00000000-0000-0000-0000-0000000000c2')$$, 'P0002', null,
  'enroll_public refuses a draft public course');
select lives_ok($$select public.enroll_public('00000000-0000-0000-0000-0000000000c1')$$, 'enroll_public joins a public published course');

-- Removal by the owner sticks.
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$update public.enrollments set status = 'removed' where user_id = '00000000-0000-0000-0000-000000000051' and course_id = '00000000-0000-0000-0000-0000000000c3'$$,
  'owner can remove a student');

reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok($$select * from public.join_course_by_code('ABCD2345')$$, '42501', null,
  'a removed student cannot rejoin by code');
do $$ begin
  update public.enrollments set status = 'left'
  where user_id = '00000000-0000-0000-0000-000000000051' and course_id = '00000000-0000-0000-0000-0000000000c3';
exception when insufficient_privilege then null; end $$;
select throws_ok($$select * from public.join_course_by_code('ABCD2345')$$, '42501', null,
  'a removed student cannot launder removed → left → rejoin');
reset role;
select is((select status from public.enrollments
           where user_id = '00000000-0000-0000-0000-000000000051' and course_id = '00000000-0000-0000-0000-0000000000c3'),
  'removed', 'the removal sticks');

reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select matches(public.rotate_join_code('00000000-0000-0000-0000-0000000000c3'), '^[A-HJKMNP-Z2-9]{8}$',
  'owner rotates to an 8-char unambiguous code');

reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select public.rotate_join_code('00000000-0000-0000-0000-0000000000c3')$$, '42501', null,
  'another teacher cannot rotate the code');

reset role;
select tests.as_anon();
select throws_ok($$select * from public.join_course_by_code('ABCD2345')$$, '42501', null, 'anon cannot join');

select * from finish();
rollback;
