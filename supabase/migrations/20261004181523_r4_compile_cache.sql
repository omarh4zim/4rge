-- R4 · Compile cache (docs 06, 13 §1).
-- Full DDC compiles are cached by SHA-256 of (code + compiler pin), so a class
-- pressing Run on the same starter code compiles it once. The cached value is
-- the compiler's own output for that exact source; nothing here is a grade.
-- Only the /api/code/compile route touches it, with the service role. No client
-- grants, no policies. Entries live 7 days and are swept on write.

create table private.compile_cache (
  hash text primary key check (hash ~ '^[0-9a-f]{64}$'),
  result text not null check (octet_length(result) <= 1048576),
  delta_dill text check (delta_dill is null or octet_length(delta_dill) <= 1048576),
  created_at timestamptz not null default now()
);
create index compile_cache_created_at on private.compile_cache (created_at);  -- the 7-day sweep
alter table private.compile_cache enable row level security;  -- no policies, no grants
revoke all on private.compile_cache from public, anon, authenticated;

-- A fresh (< 7 days) entry for p_hash, or no row.
create function public.compile_cache_get(p_hash text)
returns table (result text, delta_dill text)
language sql stable security definer set search_path = ''
as $$
  select c.result, c.delta_dill
  from private.compile_cache c
  where c.hash = p_hash and c.created_at > now() - interval '7 days';
$$;

-- Stores one entry (first writer wins; the same hash always means the same
-- output) and sweeps expired ones.
create function public.compile_cache_put(p_hash text, p_result text, p_delta_dill text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  delete from private.compile_cache c where c.created_at <= now() - interval '7 days';
  insert into private.compile_cache (hash, result, delta_dill)
  values (p_hash, p_result, p_delta_dill)
  on conflict (hash) do nothing;
end;
$$;

revoke all on function public.compile_cache_get(text), public.compile_cache_put(text, text, text)
  from public, anon, authenticated;
grant execute on function public.compile_cache_get(text), public.compile_cache_put(text, text, text)
  to service_role;
