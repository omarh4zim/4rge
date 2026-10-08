-- Practice attempts and topic progress (docs 06, 07).
begin;
\ir _fixtures.psql
select plan(14);

select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok(
  $$insert into public.attempts (user_id, exercise_id, topic_id, course_id, passed) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000005c1', '00000000-0000-0000-0000-0000000003a1', '00000000-0000-0000-0000-0000000000c3', true)$$,
  '42501', null, 'attempts cannot be inserted directly');
select is(public.open_topic('00000000-0000-0000-0000-0000000003a1')::text, 'learning', 'opening a topic marks it learning');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c1', false, 'x', 'expected 3')::text, 'learning',
  'a failed check keeps the topic at learning');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c1', true, 'x', null)::text, 'learning',
  'one passed exercise of two is still learning');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c2', true, 'x', null)::text, 'got_it',
  'two passed exercises make it got it');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c2', false, 'x', null)::text, 'got_it',
  'a later failure never downgrades got it');
select throws_ok($$select public.record_attempt('00000000-0000-0000-0000-0000000005c3', true, 'x', null)$$,
  'P0002', null, 'cannot record attempts on a draft topic''s exercise');
select throws_ok($$select public.record_attempt('00000000-0000-0000-0000-0000000005c5', true, 'x', null)$$,
  'P0002', null, 'cannot record attempts in a class you did not join');
select is((select count(*) from public.attempts)::int, 4, 'the student sees their own attempts');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.attempts)::int, 0, 'a stranger sees nobody''s attempts');
select is((select count(*) from public.topic_progress)::int, 0, 'a stranger sees nobody''s progress');
reset role;

select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.attempts)::int, 4, 'the owner sees their class''s attempts');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c1', true, 'x', null), null,
  'the owner previewing leaves no attempt');
select is((select count(*) from public.attempts where user_id = '00000000-0000-0000-0000-00000000000a')::int, 0,
  'no attempt row for the owner');
reset role;

select * from finish();
rollback;
