-- R2: rate limits (doc 07) and username/onboarding rules (doc 11).
begin;
\ir _fixtures.psql
select plan(32);

-- check_rate_limit: service role only ------------------------------------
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
select is(public.check_rate_limit('t:other', 5, 300), true, 'limits are per key');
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
select is((select count(*) from public.enrollments where user_id = '00000000-0000-0000-0000-000000000057')::int, 0,
  'no enrollment was created');
reset role;

select tests.as_user('00000000-0000-0000-0000-000000000051');
select results_eq($$select slug from public.join_course_by_code('BBBB2345')$$, $$values ('b-live')$$,
  'another user''s budget is untouched');
select is(
  (select count(*) from generate_series(1, 12) n, lateral public.join_course_by_code('BBBB2345'))::int,
  12, 'successful joins don''t use up the budget');
reset role;

-- Usernames ------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok(
  $$update public.profiles set username = 'support' where id = '00000000-0000-0000-0000-000000000057'$$,
  '23514', null, 'reserved usernames are rejected');
select throws_ok(
  $$update public.profiles set username = 'Loud' where id = '00000000-0000-0000-0000-000000000057'$$,
  '23514', null, 'uppercase usernames are rejected');
select lives_ok(
  $$update public.profiles set username = 'stranger_two' where id = '00000000-0000-0000-0000-000000000057'$$,
  'an established user can change their username once');
select throws_ok(
  $$update public.profiles set username = 'stranger_three' where id = '00000000-0000-0000-0000-000000000057'$$,
  '42501', null, 'a second change within 30 days is rejected');
update public.profiles set username_changed_at = '2000-01-01' where id = '00000000-0000-0000-0000-000000000057';
reset role;
select ok((select username_changed_at > now() - interval '1 minute' from public.profiles
           where id = '00000000-0000-0000-0000-000000000057'),
  'the client cannot backdate username_changed_at');

-- A brand-new account: no username, no type.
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
  $$update public.profiles set account_type = 'self_learner', onboarded_at = now() where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'onboarding completes with a username and a type');
select throws_ok(
  $$update public.profiles set onboarded_at = null where id = '00000000-0000-0000-0000-0000000000e1'$$,
  '42501', null, 'onboarded_at cannot be cleared');
select throws_ok(
  $$update public.profiles set username = null where id = '00000000-0000-0000-0000-0000000000e1'$$,
  '23514', null, 'a username cannot be cleared');

reset role;

-- GET /rpc/* runs read-only: every code must get the same refusal, and nothing is revealed.
create function tests.readonly_rpc(p_fn text, p_code text) returns void language plpgsql as $f$
begin
  perform set_config('transaction_read_only', 'on', true);
  if p_fn = 'preview' then perform * from public.preview_course_by_code(p_code);
  else perform * from public.join_course_by_code(p_code); end if;
end $f$;
grant execute on function tests.readonly_rpc(text, text) to authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select tests.readonly_rpc('preview', 'ABCD2345')$$, '25006', null, 'read-only preview of a valid code is refused');
select throws_ok($$select tests.readonly_rpc('preview', 'NOPE1234')$$, '25006', null, 'read-only preview of a wrong code gets the same refusal');
select throws_ok($$select tests.readonly_rpc('join', 'ABCD2345')$$, '25006', null, 'read-only join of a valid code is refused');
reset role;

-- Profile fields other users see.
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok(
  $$update public.profiles set avatar_url = 'https://evil.example/pixel.png' where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'arbitrary avatar URLs are rejected');
select throws_ok(
  $$update public.profiles set avatar_url = 'https://evil.example/storage/v1/object/public/avatars/00000000-0000-0000-0000-000000000051/a.png' where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'a look-alike storage path on another host is rejected');
select throws_ok(
  $$update public.profiles set avatar_url = 'https://abc.supabase.co/storage/v1/object/public/avatars/00000000-0000-0000-0000-000000000057/a.png' where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'someone else''s avatar folder is rejected');
select lives_ok(
  $$update public.profiles set avatar_url = 'https://abc.supabase.co/storage/v1/object/public/avatars/00000000-0000-0000-0000-000000000051/me.png' where id = '00000000-0000-0000-0000-000000000051'$$,
  'an avatar in your own storage folder is accepted');
select lives_ok(
  $$update public.profiles set avatar_url = 'https://avatars.githubusercontent.com/u/123?v=4' where id = '00000000-0000-0000-0000-000000000051'$$,
  'a GitHub avatar is accepted');
select throws_ok(
  $$update public.profiles set display_name = repeat('x', 61) where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'display names are capped at 60 characters');
select throws_ok(
  $$update public.profiles set timezone = 'Mars/Olympus' where id = '00000000-0000-0000-0000-000000000051'$$,
  '23514', null, 'unknown time zones are rejected');
reset role;

select * from finish();
rollback;
