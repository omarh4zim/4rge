-- Private courses are never listable; quest tests/solutions and quiz answers
-- are unreadable by clients; teachers see only their own courses' data.
begin;
\ir _fixtures.psql
select plan(21);

-- Stranger (signed in, not enrolled anywhere)
select tests.as_user('00000000-0000-0000-0000-000000000057');
select results_eq($$select slug from public.courses order by slug$$, $$values ('pub-live')$$,
  'stranger lists only the public published course');
select is((select count(*) from public.courses where id = '00000000-0000-0000-0000-0000000000c3')::int, 0,
  'stranger cannot read a private course by id');
select is((select count(*) from public.courses where slug = 'a-live')::int, 0,
  'stranger cannot read a private course by slug');
select is((select count(*) from public.course_items)::int, 0, 'stranger sees no private items');
select is((select count(*) from public.quests)::int, 0, 'stranger cannot read a private course''s quest');
select is((select count(*) from public.preview_course_by_code('nope'))::int, 0, 'unknown code previews nothing');

-- Enrolled student
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.courses where id = '00000000-0000-0000-0000-0000000000c3')::int, 1,
  'enrolled student can read the private course');
select results_eq($$select title from public.course_items order by title$$, $$values ('Q1')$$,
  'student sees published, released items only (not unpublished, not unreleased)');
select is((select count(*) from public.course_modules where course_id = '00000000-0000-0000-0000-0000000000c3')::int, 1,
  'student does not see the unreleased module');
select is((select count(*) from public.quests)::int, 1, 'student reads the quest behind a visible item');
select throws_ok($$select * from public.quest_secrets$$, '42501', null, 'student cannot read quest_secrets');
select throws_ok($$select * from public.quiz_secrets$$, '42501', null, 'student cannot read quiz_secrets');
select throws_ok($$select test_code from legacy.quests$$, '42501', null, 'student cannot read v1 legacy.quests tests');

-- Teacher A (owner of c3) vs teacher B
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.enrollments where course_id = '00000000-0000-0000-0000-0000000000c3')::int, 1,
  'owner sees their roster');
select is((select count(*) from public.course_items where module_id = '00000000-0000-0000-0000-0000000000e2')::int, 1,
  'owner sees items in unreleased modules');
select throws_ok($$select * from public.quest_secrets$$, '42501', null, 'even the quest author cannot read secrets from the client');
select throws_ok(
  $$update public.quests set validated_at = now() where id = '00000000-0000-0000-0000-0000000000f1'$$,
  '42501', null, 'author cannot set validated_at');

reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.enrollments where course_id = '00000000-0000-0000-0000-0000000000c3')::int, 0,
  'teacher B cannot read teacher A''s roster');
select is((select count(*) from public.submissions)::int, 0, 'teacher B cannot read teacher A''s submissions');
select results_eq($$select slug from public.courses order by slug$$, $$values ('b-live'), ('pub-live')$$,
  'teacher B lists only own + public courses');

reset role;
select ok(not has_schema_privilege('authenticated', 'legacy', 'usage')
          and not has_schema_privilege('anon', 'legacy', 'usage'),
  'legacy schema is closed to anon and authenticated');

select * from finish();
rollback;
