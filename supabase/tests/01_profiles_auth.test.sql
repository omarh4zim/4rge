-- Profiles, account types, rate limits and join-code guessing (docs 06, 07, 11).
begin;
\ir _fixtures.psql
select plan(28);

-- v2 leftovers are gone --------------------------------------------------------
select hasnt_column('public', 'profiles', 'total_xp', 'no XP on profiles');
select hasnt_column('public', 'profiles', 'public_profile', 'no public profiles');
select hasnt_table('public', 'snippets', 'no snippets table');
select hasnt_table('public', 'xp_events', 'no xp_events table');
select is(enum_range(null::public.account_type)::text, '{student,teacher}', 'account types are student | teacher');

-- check_rate_limit: service role only -------------------------------------------
select tests.as_anon();
select throws_ok($$select public.check_rate_limit('t:x', 5, 300)$$, '42501', null, 'anon cannot call check_rate_limit');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok($$select public.check_rate_limit('t:x', 5, 300)$$, '42501', null, 'authenticated cannot call check_rate_limit');
select throws_ok($$select * from private.rate_limit_hits$$, '42501', null, 'authenticated cannot read the hit log');
reset role;
select tests.as_service();
select is(
  (select array_agg(public.check_rate_limit('t:login', 5, 300) order by n) from generate_series(1, 6) n),
  array[true, true, true, true, true, false],
  '5 attempts pass, the 6th is refused');
reset role;

-- Join-code guessing: 10 failed lookups / hour / user, shared by preview + join
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is(
  (select count(*) from generate_series(1, 5) n, lateral public.preview_course_by_code('NOPE' || n))::int,
  0, '5 wrong previews return nothing');
select is(
  (select count(*) from generate_series(1, 5) n, lateral public.join_course_by_code('NOPE' || n))::int,
  0, '5 wrong joins return nothing');
select throws_ok($$select * from public.join_course_by_code('ABCD2345')$$, 'RL429', null,
  'after 10 failures even a valid code is refused (join)');
select throws_ok($$select * from public.preview_course_by_code('ABCD2345')$$, 'RL429', null,
  'after 10 failures even a valid code is refused (preview)');
reset role;

-- Usernames + onboarding -------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok(
  $$update public.profiles set username = 'support' where id = '00000000-0000-0000-0000-000000000057'$$,
  '23514', null, 'reserved usernames are rejected');
select lives_ok(
  $$update public.profiles set username = 'stranger_two' where id = '00000000-0000-0000-0000-000000000057'$$,
  'an established user can change their username once');
select throws_ok(
  $$update public.profiles set username = 'stranger_three' where id = '00000000-0000-0000-0000-000000000057'$$,
  '42501', null, 'a second change within 30 days is rejected');
reset role;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000e1', 'new@test.local', 'authenticated', 'authenticated');
select tests.as_user('00000000-0000-0000-0000-0000000000e1');
select lives_ok(
  $$update public.profiles set username = 'newbie' where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'picking the first username is allowed');
select throws_ok(
  $$update public.profiles set onboarded_at = now() where id = '00000000-0000-0000-0000-0000000000e1'$$,
  '23514', null, 'onboarding needs an account type');
select lives_ok(
  $$update public.profiles set account_type = 'student', onboarded_at = now() where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'onboarding completes with a username and a type');
select throws_ok(
  $$update public.profiles set onboarded_at = null where id = '00000000-0000-0000-0000-0000000000e1'$$,
  '42501', null, 'onboarded_at cannot be cleared');
reset role;

-- Privileged columns + other users' rows ---------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok(
  $$update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null, 'a user cannot make themselves admin');
select throws_ok(
  $$update public.profiles set avatar_url = 'https://evil.example/pixel.png' where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'arbitrary avatar URLs are rejected');
select throws_ok(
  $$update public.profiles set avatar_url = 'https://avatars.githubusercontent.com/u/123?v=4' where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'GitHub avatars are no longer accepted (Google + email only)');
select lives_ok(
  $$update public.profiles set avatar_url = 'https://lh3.googleusercontent.com/a/abc' where id = '00000000-0000-0000-0000-000000000051'$$,
  'a Google avatar is accepted');
update public.profiles set display_name = 'pwned' where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*) from public.profiles where id <> '00000000-0000-0000-0000-000000000051')::int, 0,
  'a user sees only their own profile row');
reset role;
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Teacher A', 'a user cannot update someone else''s profile');

select tests.as_user('00000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$update public.profiles set account_type = 'student' where id = '00000000-0000-0000-0000-00000000000a'$$,
  '42501', null, 'a teacher with classes cannot switch type away');
reset role;

select tests.as_anon();
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');
reset role;

select * from finish();
rollback;
