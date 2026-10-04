-- R4: compile cache (doc 13 §1). Service role only; clients can't read or write it.
begin;
\ir _fixtures.psql
select plan(11);

-- anon --------------------------------------------------------------------
select tests.as_anon();
select throws_ok($$select * from public.compile_cache_get(repeat('a', 64))$$, '42501', null, 'anon cannot call compile_cache_get');
select throws_ok($$select public.compile_cache_put(repeat('a', 64), 'x', null)$$, '42501', null, 'anon cannot call compile_cache_put');
select throws_ok($$select * from private.compile_cache$$, '42501', null, 'anon cannot read the cache table');
reset role;

-- authenticated -----------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000057');
select throws_ok($$select * from public.compile_cache_get(repeat('a', 64))$$, '42501', null, 'authenticated cannot call compile_cache_get');
select throws_ok($$select public.compile_cache_put(repeat('a', 64), 'x', null)$$, '42501', null, 'authenticated cannot call compile_cache_put');
select throws_ok($$select * from private.compile_cache$$, '42501', null, 'authenticated cannot read the cache table');
reset role;

-- service role ------------------------------------------------------------
select tests.as_service();
select is((select count(*) from public.compile_cache_get(repeat('b', 64)))::int, 0, 'miss returns no row');
select lives_ok($$select public.compile_cache_put(repeat('b', 64), 'module-js', 'dill')$$, 'service role can store an entry');
select results_eq(
  $$select result, delta_dill from public.compile_cache_get(repeat('b', 64))$$,
  $$values ('module-js'::text, 'dill'::text)$$,
  'hit returns the stored output');
select lives_ok($$select public.compile_cache_put(repeat('b', 64), 'other', null)$$, 'second write of the same hash is a no-op');
reset role;

-- expired entries are invisible and swept on the next write
update private.compile_cache set created_at = now() - interval '8 days' where hash = repeat('b', 64);
select tests.as_service();
select public.compile_cache_put(repeat('c', 64), 'fresh', null);
reset role;
-- Only look at this test's own rows: real compiles may already be cached locally.
select is(
  (select array_agg(hash order by hash) from private.compile_cache
   where hash in (repeat('b', 64), repeat('c', 64))),
  array[repeat('c', 64)],
  'expired entry swept on write; new entry stored');

select * from finish();
rollback;
