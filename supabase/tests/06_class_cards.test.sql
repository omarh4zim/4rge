-- my_classes(): only your own/joined classes, teacher name, progress counts.
begin;
\ir _fixtures.psql
select plan(7);

select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select id, teacher_name, is_owner from public.my_classes()$$,
  $$values ('00000000-0000-0000-0000-0000000000c3'::uuid, 'Teacher A'::text, false)$$,
  'a student gets only the class they joined, with the teacher''s name');
select is((select topics_published from public.my_classes()), 1,
  'counts only published topics in published lectures');
select public.record_attempt('00000000-0000-0000-0000-0000000005c1', true, 'x', null);
select is((select topics_learning from public.my_classes()), 1, 'progress counts are the student''s own');
select is((select students from public.my_classes()), null, 'students never see the class size');
reset role;

select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.my_classes())::int, 3, 'the owner gets all their classes');
select is((select students from public.my_classes() where id = '00000000-0000-0000-0000-0000000000c3'), 1,
  'the owner sees how many students joined');
reset role;

select tests.as_anon();
select throws_ok($$select * from public.my_classes()$$, '42501', null, 'anon cannot call my_classes');
reset role;

select * from finish();
rollback;
