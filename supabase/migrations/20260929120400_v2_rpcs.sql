-- v2 RPCs (docs/06-database.md §RPCs). All security definer with
-- search_path = '', explicit auth.uid() checks, execute granted per role.

-- Join codes: 8 chars from an alphabet without 0/O/1/I/L.
create function public.generate_join_code()
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(8);
  result text := '';
begin
  for i in 0..7 loop
    result := result || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
  end loop;
  return result;
end;
$$;

-- "You're about to join…" confirmation: title + teacher display name only.
create function public.preview_course_by_code(p_code text)
returns table (title text, code_label text, teacher_name text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
    select c.title, c.code_label, p.display_name
    from public.courses c join public.profiles p on p.id = c.owner_id
    where c.join_code = upper(btrim(p_code))
      and c.join_code_enabled
      and c.status = 'published'
      and c.visibility = 'private';
end;
$$;

-- Idempotent. Re-joining after leaving reactivates; a removed student can't rejoin by code.
-- Rate limited at the API layer (10 tries/hour/user).
create function public.join_course_by_code(p_code text)
returns table (id uuid, slug text, title text)
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_course public.courses;
  v_status text;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select * into v_course from public.courses c
  where c.join_code = upper(btrim(p_code))
    and c.join_code_enabled
    and c.status = 'published'
    and c.visibility = 'private';
  if not found then
    raise exception 'invalid or disabled join code' using errcode = 'P0002';
  end if;

  select e.status into v_status from public.enrollments e
  where e.user_id = v_uid and e.course_id = v_course.id;

  if v_status = 'removed' then
    raise exception 'you were removed from this course; ask the teacher' using errcode = '42501';
  elsif v_status is null then
    insert into public.enrollments (user_id, course_id) values (v_uid, v_course.id)
    on conflict do nothing;
  elsif v_status = 'left' then
    update public.enrollments set status = 'active', enrolled_at = now()
    where user_id = v_uid and course_id = v_course.id;
  end if;

  return query select v_course.id, v_course.slug, v_course.title;
end;
$$;

create function public.enroll_public(p_course_id uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.courses c
    where c.id = p_course_id and c.visibility = 'public' and c.status = 'published'
  ) then
    raise exception 'course not found' using errcode = 'P0002';
  end if;
  insert into public.enrollments (user_id, course_id) values (v_uid, p_course_id)
  on conflict (user_id, course_id) do update set status = 'active'
    where public.enrollments.status = 'left';
end;
$$;

create function public.rotate_join_code(p_course_id uuid)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_code text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.courses c
    where c.id = p_course_id and c.owner_id = auth.uid() and c.visibility = 'private'
  ) then
    raise exception 'not the owner of a private course' using errcode = '42501';
  end if;
  loop
    v_code := public.generate_join_code();
    exit when not exists (select 1 from public.courses c where c.join_code = v_code);
  end loop;
  update public.courses set join_code = v_code where id = p_course_id;
  return v_code;
end;
$$;

-- Login by username. Service role only.
create function public.resolve_username_email(p_username text)
returns text
language sql stable security definer set search_path = ''
as $$
  select u.email::text
  from public.profiles p join auth.users u on u.id = p.id
  where p.username = p_username::extensions.citext;
$$;

-- The only way XP is granted. Service role only. Idempotent on
-- (user, item, reason); streak is updated in the same transaction, in the
-- user's own timezone, and only when XP was actually inserted.
create function public.award_xp(p_user_id uuid, p_item_id uuid, p_reason text, p_amount int)
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_inserted boolean;
  v_tz text;
  v_today date;
  v_last date;
begin
  if p_amount is null or p_amount < 0 then
    raise exception 'amount must be >= 0' using errcode = '22023';
  end if;

  insert into public.xp_events (user_id, item_id, reason, amount)
  values (p_user_id, p_item_id, p_reason, p_amount)
  on conflict (user_id, item_id, reason) do nothing;
  v_inserted := found;
  if not v_inserted then
    return false;
  end if;

  select p.timezone, p.last_active_date into v_tz, v_last
  from public.profiles p where p.id = p_user_id
  for update;
  begin
    v_today := (now() at time zone v_tz)::date;
  exception when others then
    v_today := (now() at time zone 'UTC')::date;  -- bad tz string
  end;

  update public.profiles p set
    total_xp = p.total_xp + p_amount,
    current_streak = case
      when v_last = v_today then p.current_streak
      when v_last = v_today - 1 then p.current_streak + 1
      else 1
    end,
    longest_streak = greatest(p.longest_streak, case
      when v_last = v_today then p.current_streak
      when v_last = v_today - 1 then p.current_streak + 1
      else 1
    end),
    last_active_date = v_today
  where p.id = p_user_id;

  return true;
end;
$$;

revoke all on function
  public.generate_join_code(), public.preview_course_by_code(text), public.join_course_by_code(text),
  public.enroll_public(uuid), public.rotate_join_code(uuid), public.resolve_username_email(text),
  public.award_xp(uuid, uuid, text, int)
from public, anon, authenticated;

grant execute on function
  public.preview_course_by_code(text), public.join_course_by_code(text),
  public.enroll_public(uuid), public.rotate_join_code(uuid)
to authenticated;

grant execute on function
  public.resolve_username_email(text), public.award_xp(uuid, uuid, text, int)
to service_role;
