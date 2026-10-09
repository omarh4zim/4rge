-- INSERT ... RETURNING by the owner (the app's create flows) must pass RLS.
begin;
\ir _fixtures.psql
select plan(4);

select tests.as_user('00000000-0000-0000-0000-00000000000b');
select lives_ok($$insert into public.courses (owner_id, title) values ('00000000-0000-0000-0000-00000000000b', 'New class') returning id$$,
  'a teacher creates a class and gets its id back');
select lives_ok($$insert into public.lectures (course_id, title) values ('00000000-0000-0000-0000-0000000000c5', 'L') returning id$$,
  'the owner creates a lecture and gets its id back');
select lives_ok($$insert into public.topics (lecture_id, course_id, title) values ('00000000-0000-0000-0000-0000000001e5', '00000000-0000-0000-0000-0000000000c5', 'T') returning id$$,
  'the owner creates a topic and gets its id back');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.topics where title = 'T')::int, 0,
  'a student still cannot see the other class''s new draft topic');
reset role;

select * from finish();
rollback;
