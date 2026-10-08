-- R4 · Security review fixes (docs 06, 07, 13).
--   1. Compile cache is bounded: ≤ 192 KB per entry, ≤ 500 entries, 24 h TTL.
--      (Unbounded, one scripted account could fill the database.)
--   2. Snippets are no longer listable or writable around the app:
--      - no table reads of other people's snippets; shared ones are read one at a
--        time by slug (get_shared_snippet) or per public profile (public_snippets_of),
--        without owner ids, crediting the author only if their profile is public;
--      - clients write only title/code; sharing goes through share_snippet /
--        unshare_snippet, which make the slug server-side and are rate limited;
--      - share_slug has a fixed format (no vanity slugs) and code a byte cap.

-- 1. COMPILE CACHE LIMITS ----------------------------------------------------
alter table private.compile_cache
  drop constraint if exists compile_cache_result_check,
  drop constraint if exists compile_cache_delta_dill_check,
  add constraint compile_cache_entry_size
    check (octet_length(result) + coalesce(octet_length(delta_dill), 0) <= 196608);

create or replace function public.compile_cache_get(p_hash text)
returns table (result text, delta_dill text)
language sql stable security definer set search_path = ''
as $$
  select c.result, c.delta_dill
  from private.compile_cache c
  where c.hash = p_hash and c.created_at > now() - interval '24 hours';
$$;

-- Stores one entry (first writer wins), drops expired ones, and keeps at most
-- the 500 newest. Entries over the size cap are simply not stored.
create or replace function public.compile_cache_put(p_hash text, p_result text, p_delta_dill text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if octet_length(p_result) + coalesce(octet_length(p_delta_dill), 0) > 196608 then
    return;
  end if;
  delete from private.compile_cache c where c.created_at <= now() - interval '24 hours';
  insert into private.compile_cache (hash, result, delta_dill)
  values (p_hash, p_result, p_delta_dill)
  on conflict (hash) do nothing;
  delete from private.compile_cache c
  where c.hash in (
    select c2.hash from private.compile_cache c2 order by c2.created_at desc offset 500
  );
end;
$$;

revoke all on function public.compile_cache_get(text), public.compile_cache_put(text, text, text)
  from public, anon, authenticated;
grant execute on function public.compile_cache_get(text), public.compile_cache_put(text, text, text)
  to service_role;

-- 2. SNIPPETS ----------------------------------------------------------------
alter table public.snippets
  add constraint snippets_share_slug_format
    check (share_slug is null or share_slug ~ '^[A-HJ-NP-Za-km-z2-9]{10}$'),
  add constraint snippets_code_bytes check (octet_length(code) < 102400);

-- Reads: own rows only. Shared snippets go through the functions below.
drop policy snippets_select_public on public.snippets;
revoke select on public.snippets from anon;

-- Writes: title/code only (owner_id/forked_from on insert); RLS still pins owner_id.
revoke insert, update on public.snippets from authenticated;
grant insert (owner_id, title, code, forked_from) on public.snippets to authenticated;
grant update (title, code) on public.snippets to authenticated;

-- One shared snippet by its link. Author = username only if their profile is public.
create function public.get_shared_snippet(p_slug text)
returns table (id uuid, title text, code text, updated_at timestamptz, author text)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.title, s.code, s.updated_at,
         case when p.public_profile then p.username end
  from public.snippets s
  join public.profiles p on p.id = s.owner_id
  where s.share_slug = p_slug and s.is_public;
$$;

-- Shared snippets listed on /u/[username]: only for public profiles (or yourself).
create function public.public_snippets_of(p_username text)
returns table (title text, share_slug text, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select s.title, s.share_slug, s.updated_at
  from public.snippets s
  join public.profiles p on p.id = s.owner_id
  where p.username = lower(p_username)
    and (p.public_profile or p.id = (select auth.uid()))
    and s.is_public and s.share_slug is not null
  order by s.updated_at desc
  limit 12;
$$;

-- Share one of your snippets: public + a server-made slug (kept if it had one).
-- Error RL429 = too many share/save attempts (same budget as the app's snippetWrite).
create function public.share_snippet(p_id uuid)
returns table (id uuid, title text, is_public boolean, share_slug text, updated_at timestamptz)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  key text;
  slug text;
  bytes bytea;
begin
  if uid is null or not exists (
    select 1 from public.profiles p where p.id = uid and p.onboarded_at is not null
  ) then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  key := 'snippetWrite:user:' || uid::text;
  perform pg_advisory_xact_lock(hashtext(key));
  if private.rate_limit_exceeded(key, 60, 600) then
    raise exception 'too many attempts' using errcode = 'RL429';
  end if;
  perform private.rate_limit_record(key, 600);

  select s.share_slug into slug from public.snippets s where s.id = p_id and s.owner_id = uid;
  if not found then
    raise exception 'snippet not found' using errcode = 'P0002';
  end if;
  for attempt in 1..5 loop
    if slug is null then
      bytes := extensions.gen_random_bytes(10);
      slug := '';
      for i in 0..9 loop
        slug := slug || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
      end loop;
    end if;
    begin
      update public.snippets s set is_public = true, share_slug = slug
      where s.id = p_id and s.owner_id = uid;
      exit;
    exception when unique_violation then
      slug := null; -- collision: try another
    end;
  end loop;
  return query
    select s.id, s.title, s.is_public, s.share_slug, s.updated_at
    from public.snippets s where s.id = p_id and s.owner_id = uid and s.is_public;
end;
$$;

-- Stop sharing (the slug is kept, so sharing again restores the same link).
create function public.unshare_snippet(p_id uuid)
returns table (id uuid, title text, is_public boolean, share_slug text, updated_at timestamptz)
language sql volatile security definer set search_path = ''
as $$
  update public.snippets s set is_public = false
  where s.id = p_id and s.owner_id = (select auth.uid())
  returning s.id, s.title, s.is_public, s.share_slug, s.updated_at;
$$;

revoke all on function public.get_shared_snippet(text), public.public_snippets_of(text),
  public.share_snippet(uuid), public.unshare_snippet(uuid) from public, anon, authenticated;
grant execute on function public.get_shared_snippet(text), public.public_snippets_of(text)
  to anon, authenticated;
grant execute on function public.share_snippet(uuid), public.unshare_snippet(uuid) to authenticated;
