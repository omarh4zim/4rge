-- Tutor log, flags, exams, pulse reports and storage (docs 06, 07).
begin;
\ir _fixtures.psql
select plan(20);

insert into public.tutor_messages (user_id, course_id, topic_id, role, content) values
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000003a1', 'user', 'why setState?'),
  ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000003a1', 'assistant', 'because...');

-- Tutor --------------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.tutor_messages)::int, 2, 'a student reads their own tutor thread');
select throws_ok(
  $$insert into public.tutor_messages (user_id, course_id, role, content) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c3', 'user', 'x')$$,
  '42501', null, 'tutor messages are written only by the server');
select throws_ok($$select * from public.tutor_questions('00000000-0000-0000-0000-0000000000c3')$$,
  '42501', null, 'a student cannot read the class question log');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.tutor_messages)::int, 0, 'nobody else reads a student''s thread');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select results_eq($$select content, student from public.tutor_questions('00000000-0000-0000-0000-0000000000c3')$$,
  $$values ('why setState?'::text, null::text)$$, 'the owner sees questions, anonymized by default');
update public.courses set anonymize_questions = false where id = '00000000-0000-0000-0000-0000000000c3';
select results_eq($$select student from public.tutor_questions('00000000-0000-0000-0000-0000000000c3')$$,
  $$values ('student_one'::text)$$, 'with anonymizing off, the owner sees usernames');
select is((select count(*) from public.tutor_messages)::int, 0, 'the owner does not read raw threads');
reset role;

-- Flags ----------------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select lives_ok(
  $$insert into public.flags (user_id, course_id, topic_id, note) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000003a1', 'Slide 3 says CSCI410')$$,
  'a student flags a visible topic');
select throws_ok(
  $$insert into public.flags (user_id, course_id, topic_id, note) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000003a2', 'x')$$,
  '42501', null, 'cannot flag a hidden topic');
select throws_ok(
  $$insert into public.flags (user_id, course_id, topic_id, note) values ('00000000-0000-0000-0000-000000000057', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000003a1', 'x')$$,
  '42501', null, 'cannot flag as someone else');
update public.flags set status = 'resolved';
reset role;
select is((select status from public.flags limit 1), 'open', 'a student cannot resolve flags');
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select lives_ok($$update public.flags set status = 'resolved', resolved_at = now()$$, 'the owner resolves flags');
reset role;

-- Exams ----------------------------------------------------------------------------
insert into public.exams (id, course_id, title, status, lecture_ids) values
  ('00000000-0000-0000-0000-0000000006d1', '00000000-0000-0000-0000-0000000000c3', 'Exam 2', 'published', '{00000000-0000-0000-0000-0000000001e1}'),
  ('00000000-0000-0000-0000-0000000006d2', '00000000-0000-0000-0000-0000000000c3', 'Draft exam', 'draft', '{}');
select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select title from public.exams$$, $$values ('Exam 2')$$, 'students see published exams only');
select isnt(public.record_exam_attempt('00000000-0000-0000-0000-0000000006d1',
  '[{"passed": true}, {"passed": false}, {"passed": true}]'::jsonb), null, 'a student records an exam attempt');
select results_eq($$select total, correct from public.exam_attempts$$, $$values (3, 2)$$,
  'totals are computed by the server');
select throws_ok($$select public.record_exam_attempt('00000000-0000-0000-0000-0000000006d2', '[]'::jsonb)$$,
  'P0002', null, 'draft exams cannot be attempted');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok($$select public.record_exam_attempt('00000000-0000-0000-0000-0000000006d1', '[]'::jsonb)$$,
  'P0002', null, 'strangers cannot attempt the exam');
reset role;

-- Pulse + storage ------------------------------------------------------------------
insert into public.pulse_reports (course_id, period_start, period_end, content) values
  ('00000000-0000-0000-0000-0000000000c3', now() - interval '7 days', now(), '{"summary":"ok"}');
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.pulse_reports)::int, 0, 'students cannot read pulse reports');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.pulse_reports)::int, 1, 'the owner reads pulse reports');
reset role;

insert into storage.objects (bucket_id, name, owner) values
  ('course-materials', 'courses/00000000-0000-0000-0000-0000000000c3/lectures/l1.pdf', '00000000-0000-0000-0000-00000000000a');
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from storage.objects where bucket_id = 'course-materials')::int, 0,
  'students cannot read uploaded lecture files');
reset role;

select * from finish();
rollback;
