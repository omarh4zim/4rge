-- Storage buckets (docs/06-database.md §Storage).
--   course-materials: private, PDF only, <= 25 MB, path courses/<course_id>/<file>.
--     Read if can_view_course, write/delete if course owner. Served via signed URLs.
--   avatars: public read, owner write under <user_id>/..., images only, <= 2 MB.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('course-materials', 'course-materials', false, 25 * 1024 * 1024, array['application/pdf']),
  ('avatars', 'avatars', true, 2 * 1024 * 1024, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;

-- course id from 'courses/<uuid>/<file>'; null if the path doesn't match.
create function public.material_course_id(p_name text)
returns uuid
language plpgsql immutable set search_path = ''
as $$
declare
  parts text[] := string_to_array(p_name, '/');
begin
  if array_length(parts, 1) >= 3 and parts[1] = 'courses'
     and parts[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return parts[2]::uuid;
  end if;
  return null;
end;
$$;
grant execute on function public.material_course_id(text) to authenticated;

create policy materials_read on storage.objects
  for select to authenticated using (
    bucket_id = 'course-materials' and public.can_view_course(public.material_course_id(name))
  );
create policy materials_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'course-materials' and public.is_course_owner(public.material_course_id(name))
  );
create policy materials_update on storage.objects
  for update to authenticated
  using (bucket_id = 'course-materials' and public.is_course_owner(public.material_course_id(name)))
  with check (bucket_id = 'course-materials' and public.is_course_owner(public.material_course_id(name)));
create policy materials_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'course-materials' and public.is_course_owner(public.material_course_id(name))
  );

-- Public bucket: reads go through the public URL, no select policy needed.
create policy avatars_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy avatars_update on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
  );
