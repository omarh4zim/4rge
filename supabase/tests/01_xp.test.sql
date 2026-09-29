-- R0 hole: self-granted XP. XP only via award_xp (service role), idempotent.
begin;
\ir _fixtures.psql
select plan(12);

select tests.as_user('00000000-0000-0000-0000-000000000051');

select throws_ok(
  $$insert into public.xp_events (user_id, reason, amount) values ('00000000-0000-0000-0000-000000000051', 'hack', 999999)$$,
  '42501', null, 'student cannot insert xp_events');
select throws_ok(
  $$update public.profiles set total_xp = 999999 where id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null, 'student cannot set own total_xp');
select throws_ok(
  $$update public.profiles set current_streak = 500, longest_streak = 500 where id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null, 'student cannot set own streak');
select throws_ok(
  $$select public.award_xp('00000000-0000-0000-0000-000000000051', null, 'hack', 999999)$$,
  '42501', null, 'student cannot execute award_xp');
select throws_ok(
  $$insert into public.submissions (user_id, item_id, code, passed) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a1', 'x', true)$$,
  '42501', null, 'student cannot insert a fake passing submission');

reset role;
select tests.as_anon();
select throws_ok(
  $$select public.award_xp('00000000-0000-0000-0000-000000000051', null, 'hack', 1)$$,
  '42501', null, 'anon cannot execute award_xp');

reset role;
select tests.as_service();
select is(public.award_xp('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a1', 'quest_passed', 20),
  true, 'service role awards XP once');
select is(public.award_xp('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a1', 'quest_passed', 20),
  false, 'second identical award is a no-op');
select is(public.award_xp('00000000-0000-0000-0000-000000000051', null, 'daily:2026-09-29', 5),
  true, 'item-less XP awards once');
select is(public.award_xp('00000000-0000-0000-0000-000000000051', null, 'daily:2026-09-29', 5),
  false, 'item-less XP is idempotent too (nulls not distinct)');

reset role;
select results_eq(
  $$select total_xp, current_streak from public.profiles where id = '00000000-0000-0000-0000-000000000051'$$,
  $$values (25, 1)$$,
  'total_xp counts each award once; streak started');

select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.xp_events)::int, 0, 'stranger sees no one else''s XP events');

select * from finish();
rollback;
