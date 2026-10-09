-- Concept-only topics reach "got it" (docs 06).
begin;
\ir _fixtures.psql
select plan(8);

-- t6: only an explain exercise   t7: no exercises   t8: a write and an explain
insert into public.topics (id, lecture_id, course_id, position, title, status) values
  ('00000000-0000-0000-0000-0000000003a6', '00000000-0000-0000-0000-0000000001e1', '00000000-0000-0000-0000-0000000000c3', 3, 'Why mobile', 'published'),
  ('00000000-0000-0000-0000-0000000003a7', '00000000-0000-0000-0000-0000000001e1', '00000000-0000-0000-0000-0000000000c3', 4, 'About',      'published'),
  ('00000000-0000-0000-0000-0000000003a8', '00000000-0000-0000-0000-0000000001e1', '00000000-0000-0000-0000-0000000000c3', 5, 'Mixed',      'published');
insert into public.exercises (id, topic_id, course_id, kind, title, prompt) values
  ('00000000-0000-0000-0000-0000000005c6', '00000000-0000-0000-0000-0000000003a6', '00000000-0000-0000-0000-0000000000c3', 'explain', 'Why',   'Explain why'),
  ('00000000-0000-0000-0000-0000000005c8', '00000000-0000-0000-0000-0000000003a8', '00000000-0000-0000-0000-0000000000c3', 'write',   'Write', 'Write it'),
  ('00000000-0000-0000-0000-0000000005c9', '00000000-0000-0000-0000-0000000003a8', '00000000-0000-0000-0000-0000000000c3', 'explain', 'Say',   'Explain it');

select tests.as_user('00000000-0000-0000-0000-000000000051');
select is(public.open_topic('00000000-0000-0000-0000-0000000003a7')::text, 'got_it',
  'a topic with nothing to practice is got it once opened');
select is(public.open_topic('00000000-0000-0000-0000-0000000003a6')::text, 'learning',
  'an explain-only topic starts at learning');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c6', false, 'Because…', 'Explain it: partly')::text, 'got_it',
  'answering every explain exercise makes it got it, whatever the feedback');
select is(public.open_topic('00000000-0000-0000-0000-0000000003a6')::text, 'got_it',
  'reopening keeps got it');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c9', true, 'x', 'Explain it: good')::text, 'learning',
  'in a topic with runnable exercises, explain answers do not count');
select is(public.record_attempt('00000000-0000-0000-0000-0000000005c8', true, 'x', null)::text, 'got_it',
  'its runnable exercise passing makes it got it');
select throws_ok($$select private.my_topic_level('00000000-0000-0000-0000-0000000003a6')$$,
  '42501', null, 'students cannot call the level helper directly');
reset role;

select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is(public.open_topic('00000000-0000-0000-0000-0000000003a7'), null,
  'the owner previewing leaves no progress');
reset role;

select * from finish();
rollback;
