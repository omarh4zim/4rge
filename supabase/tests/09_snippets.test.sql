-- R4 security: shared snippets are read one at a time by slug, never listed;
-- sharing goes through share_snippet (server-made slug, rate limited); clients
-- write only title/code. Plus the bounded compile cache.
begin;
\ir _fixtures.psql
select plan(19);

-- student_one (…51) owns a private snippet; profile private at first.
insert into public.snippets (id, owner_id, title, code) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000051', 'Mine', 'void main() {}');

-- Direct writes of share columns are refused -----------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select throws_ok(
  $$update public.snippets set is_public = true where id = '00000000-0000-0000-0000-0000000000c1'$$,
  '42501', null, 'owner cannot flip is_public directly');
select throws_ok(
  $$update public.snippets set share_slug = 'Official4RGEAnswers' where id = '00000000-0000-0000-0000-0000000000c1'$$,
  '42501', null, 'owner cannot pick a vanity slug');
select throws_ok(
  $$insert into public.snippets (owner_id, title, code, is_public, share_slug)
    values ('00000000-0000-0000-0000-000000000051', 'x', 'x', true, 'abcdefghjk')$$,
  '42501', null, 'cannot insert an already-shared snippet');
select lives_ok(
  $$update public.snippets set title = 'Renamed', code = 'void main() { print(1); }'
    where id = '00000000-0000-0000-0000-0000000000c1'$$,
  'owner can still edit title and code');

-- Sharing through the RPC --------------------------------------------------------
select ok(
  (select s.share_slug ~ '^[A-HJ-NP-Za-km-z2-9]{10}$' and s.is_public
   from public.share_snippet('00000000-0000-0000-0000-0000000000c1') s),
  'share_snippet makes it public with a server-made 10-char slug');
select is(
  (select s.share_slug from public.share_snippet('00000000-0000-0000-0000-0000000000c1') s),
  (select share_slug from public.snippets where id = '00000000-0000-0000-0000-0000000000c1'),
  'sharing again keeps the same link');
-- Remember the slug while we can read our own row (anon can't read the table).
select set_config('tests.slug',
  (select share_slug from public.snippets where id = '00000000-0000-0000-0000-0000000000c1'), false);
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok(
  $$select * from public.share_snippet('00000000-0000-0000-0000-0000000000c1')$$,
  'P0002', null, 'a stranger cannot share someone else''s snippet');
select is((select count(*) from public.unshare_snippet('00000000-0000-0000-0000-0000000000c1'))::int, 0,
  'a stranger cannot unshare it either');

-- Reading a shared snippet ----------------------------------------------------------
select is((select count(*) from public.snippets)::int, 0, 'stranger still cannot list snippets');
reset role;
select tests.as_anon();
select throws_ok($$select * from public.snippets$$, '42501', null, 'anon cannot read the table');
select results_eq(
  $$select title, author from public.get_shared_snippet(current_setting('tests.slug'))$$,
  $$values ('Renamed'::text, null::text)$$,
  'anon reads a shared snippet by its slug; private-profile author stays anonymous');
reset role;
select is(
  (select count(*) from public.public_snippets_of('student_one'))::int, 0,
  'private profile: its shared snippets are not listed');
update public.profiles set public_profile = true where id = '00000000-0000-0000-0000-000000000051';
select tests.as_anon();
select results_eq(
  $$select author from public.get_shared_snippet(current_setting('tests.slug'))$$,
  $$values ('student_one'::text)$$,
  'public profile: the author is credited');
select is((select count(*) from public.public_snippets_of('student_one'))::int, 1,
  'public profile: shared snippets are listed');
reset role;

-- Unshare ---------------------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select s.is_public from public.unshare_snippet('00000000-0000-0000-0000-0000000000c1') s), false,
  'owner can unshare');
reset role;
select tests.as_anon();
select is(
  (select count(*) from public.get_shared_snippet(current_setting('tests.slug')))::int, 0,
  'an unshared link no longer resolves');
reset role;

-- Not onboarded: cannot share ------------------------------------------------------
update public.profiles set onboarded_at = null where id = '00000000-0000-0000-0000-000000000057';
insert into public.snippets (id, owner_id, title, code) values
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-000000000057', 'x', 'x');
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok($$select * from public.share_snippet('00000000-0000-0000-0000-0000000000c2')$$,
  '42501', null, 'a not-onboarded account cannot publish');
reset role;

-- Compile cache bounds -------------------------------------------------------------
select tests.as_service();
select public.compile_cache_put(repeat('d', 64), repeat('x', 200000), null);
select is((select count(*) from public.compile_cache_get(repeat('d', 64)))::int, 0,
  'entries over 192 KB are not cached');
select public.compile_cache_put(lpad(to_hex(n), 64, '0'), 'js', null) from generate_series(1, 510) n;
reset role;
select ok((select count(*) from private.compile_cache) <= 500, 'the cache keeps at most 500 entries');

select * from finish();
rollback;
