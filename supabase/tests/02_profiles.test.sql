-- R0 holes: readable emails, self-set teacher/admin role.
begin;
\ir _fixtures.psql
select plan(16);

select hasnt_column('public', 'profiles', 'email', 'profiles has no email column');
select hasnt_column('public', 'public_profiles', 'email', 'public_profiles has no email column');
select hasnt_column('public', 'public_profiles', 'is_admin', 'public_profiles has no is_admin column');

-- Stranger reads nothing of another profile except the safe view.
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.profiles)::int, 1, 'user reads only their own profile row');
select is((select count(*) from public.profiles where id = '00000000-0000-0000-0000-000000000051')::int, 0,
  'user cannot read another user''s profile');
select results_eq(
  $$select username::text from public.public_profiles where id = '00000000-0000-0000-0000-000000000051'$$,
  $$values ('student_one')$$,
  'safe columns of other users are visible through public_profiles');
select throws_ok($$select resolve_username_email('student_one')$$, '42501', null,
  'authenticated cannot resolve username → email');

-- Anon can read neither.
reset role;
select tests.as_anon();
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');
select throws_ok($$select * from public.public_profiles$$, '42501', null, 'anon cannot read public_profiles');

-- Role escalation.
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok(
  $$update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null, 'user cannot make themselves admin');
select lives_ok(
  $$update public.profiles set account_type = 'teacher' where id = '00000000-0000-0000-0000-000000000051'$$,
  'account type teacher is self-selectable (by design, docs 00/07)');
select throws_ok(
  $$insert into public.courses (owner_id, slug, title, visibility, status) values ('00000000-0000-0000-0000-000000000051', 'mine', 'Mine', 'public', 'published')$$,
  '42501', null, 'a self-selected teacher cannot create a public course');
update public.profiles set display_name = 'pwned' where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Teacher A', 'user cannot update someone else''s profile (row unchanged)');

reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$update public.courses set visibility = 'public', join_code = null where id = '00000000-0000-0000-0000-0000000000c3'$$,
  '42501', null, 'teacher cannot make their own course public');
select throws_ok(
  $$update public.profiles set account_type = 'student' where id = '00000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'teacher who owns courses cannot switch type away');

reset role;
select tests.as_user('00000000-0000-0000-0000-0000000000ad');
select lives_ok(
  $$update public.courses set status = 'published' where id = '00000000-0000-0000-0000-0000000000c2'$$,
  'admin can publish a public course');

select * from finish();
rollback;
