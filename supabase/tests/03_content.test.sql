-- Lecture content visibility and secrets (docs 06, 07).
begin;
\ir _fixtures.psql
select plan(22);

-- Student (enrolled in c3) ------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select id from public.lectures order by id$$,
  $$values ('00000000-0000-0000-0000-0000000001e1'::uuid)$$,
  'a student sees only published lectures of their class');
select results_eq($$select id from public.topics order by id$$,
  $$values ('00000000-0000-0000-0000-0000000003a1'::uuid)$$,
  'a student sees only published topics inside published lectures');
select results_eq($$select id from public.examples order by id$$,
  $$values ('00000000-0000-0000-0000-0000000004b1'::uuid)$$,
  'examples follow topic visibility');
select results_eq($$select id from public.exercises order by id$$,
  $$values ('00000000-0000-0000-0000-0000000005c1'::uuid), ('00000000-0000-0000-0000-0000000005c2'::uuid)$$,
  'exercises follow topic visibility');
select results_eq($$select number from public.lecture_slides$$, $$values (1)$$,
  'slides of published lectures only');
select is((select count(*) from public.lecture_files)::int, 0, 'lecture files (solutions) are owner-only');
select throws_ok($$select * from public.exercise_secrets$$, '42501', null, 'a student cannot read exercise secrets');
select throws_ok(
  $$insert into public.topics (lecture_id, course_id, title) values ('00000000-0000-0000-0000-0000000001e1', '00000000-0000-0000-0000-0000000000c3', 'x')$$,
  '42501', null, 'a student cannot add topics');
update public.examples set code = 'pwned' where id = '00000000-0000-0000-0000-0000000004b1';
reset role;
select is((select code from public.examples where id = '00000000-0000-0000-0000-0000000004b1'),
  'void main() { print(1 + 2); }', 'a student cannot edit examples');

-- Stranger + anon --------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.lectures)::int, 0, 'a stranger sees no lectures');
select is((select count(*) from public.exercises)::int, 0, 'a stranger sees no exercises');
reset role;
select tests.as_anon();
select throws_ok($$select * from public.topics$$, '42501', null, 'anon cannot read topics at all');
reset role;

-- Owner ------------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.topics)::int, 3, 'the owner sees drafts too');
select is((select count(*) from public.lecture_files)::int, 1, 'the owner sees lecture files');
select throws_ok($$select * from public.exercise_secrets$$, '42501', null,
  'even the owner reads secrets only through the server');
select lives_ok(
  $$insert into public.topics (lecture_id, course_id, title) values ('00000000-0000-0000-0000-0000000001e1', '00000000-0000-0000-0000-0000000000c5', 'New')$$,
  'the owner adds a topic (course_id is taken from the lecture)');
select is((select course_id from public.topics where title = 'New'), '00000000-0000-0000-0000-0000000000c3'::uuid,
  'a spoofed course_id is replaced by the lecture''s class');
select throws_ok(
  $$insert into public.lectures (course_id, title) values ('00000000-0000-0000-0000-0000000000c5', 'Into B')$$,
  '42501', null, 'a teacher cannot add lectures to someone else''s class');
update public.lectures set status = 'published' where id = '00000000-0000-0000-0000-0000000001e2';
select isnt((select published_at from public.lectures where id = '00000000-0000-0000-0000-0000000001e2'), null,
  'publishing stamps published_at');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.topics where id = '00000000-0000-0000-0000-0000000003a3')::int, 1,
  'once its lecture is published, the published topic appears');
reset role;

-- Teacher B cannot see A's content -----------------------------------------------
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.topics where course_id = '00000000-0000-0000-0000-0000000000c3')::int, 0,
  'another teacher cannot see this class''s topics');
select is((select count(*) from public.lecture_slides where lecture_id = '00000000-0000-0000-0000-0000000001e1')::int, 0,
  'another teacher cannot read this class''s slides');
reset role;

select * from finish();
rollback;
