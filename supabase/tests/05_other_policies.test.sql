-- Policies not covered by 01–04: announcements, live sessions/snapshots,
-- notifications, snippets, item_progress, storage buckets.
begin;
\ir _fixtures.psql
select plan(32);

-- Extra fixtures (as postgres): all on A's course c3, where the student is enrolled.
insert into public.course_announcements (course_id, author_id, body_md) values
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000000a', 'Welcome');
insert into public.live_sessions (id, course_id, host_id, title) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000000a', 'Lecture 1');
insert into public.live_snapshots (session_id, code) values ('00000000-0000-0000-0000-0000000000d1', 'void main() {}');
insert into public.notifications (id, user_id, kind, payload) values
  (1001, '00000000-0000-0000-0000-000000000051', 'announcement', '{"course":"c3"}');
insert into public.snippets (id, owner_id, title, code, is_public) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000051', 'Shared', 'void main() {}', true),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000051', 'Private', 'void main() {}', false);
insert into storage.objects (bucket_id, name) values
  ('course-materials', 'courses/00000000-0000-0000-0000-0000000000c3/week1.pdf');
-- Since R3 a file is readable through a visible material item that points at it.
insert into public.course_items (module_id, kind, title, position, published, material_path) values
  ('00000000-0000-0000-0000-0000000000e1', 'material', 'Week 1 PDF', 9, true,
   'courses/00000000-0000-0000-0000-0000000000c3/week1.pdf');

-- ANNOUNCEMENTS -------------------------------------------------------------
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.course_announcements)::int, 1, 'enrolled student reads the announcement');
select throws_ok(
  $$insert into public.course_announcements (course_id, author_id, body_md) values ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000051', 'spam')$$,
  '42501', null, 'student cannot post an announcement');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.course_announcements)::int, 0, 'stranger reads no announcements');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$insert into public.course_announcements (course_id, author_id, body_md) values ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000000b', 'hi')$$,
  '42501', null, 'another teacher cannot post in A''s course');

-- LIVE SESSIONS -------------------------------------------------------------
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.live_sessions)::int, 1, 'enrolled student sees the live session');
select is((select count(*) from public.live_snapshots)::int, 1, 'enrolled student sees its snapshots');
select throws_ok(
  $$insert into public.live_sessions (course_id, host_id) values ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000051')$$,
  '42501', null, 'student cannot start a live session');
select throws_ok(
  $$insert into public.live_snapshots (session_id, code) values ('00000000-0000-0000-0000-0000000000d1', 'hacked')$$,
  '42501', null, 'student cannot write snapshots');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.live_sessions)::int, 0, 'stranger sees no live session');
select is((select count(*) from public.live_snapshots)::int, 0, 'stranger sees no snapshots');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$insert into public.live_snapshots (session_id, code, label) values ('00000000-0000-0000-0000-0000000000d1', 'void main() {}', 'Checkpoint 1')$$,
  'host can pin a checkpoint');

-- NOTIFICATIONS -------------------------------------------------------------
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from public.notifications)::int, 1, 'user reads own notifications');
select lives_ok($$update public.notifications set read_at = now() where id = 1001$$, 'user can mark own notification read');
select throws_ok($$update public.notifications set payload = '{}' where id = 1001$$, '42501', null,
  'user cannot rewrite a notification');
select throws_ok(
  $$insert into public.notifications (user_id, kind, payload) values ('00000000-0000-0000-0000-000000000057', 'announcement', '{}')$$,
  '42501', null, 'user cannot create notifications');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from public.notifications)::int, 0, 'user cannot read others'' notifications');

-- SNIPPETS ------------------------------------------------------------------
select is((select count(*) from public.snippets)::int, 0,
  'another user cannot read anyone''s snippets from the table (shared ones go through get_shared_snippet)');
update public.snippets set code = 'hacked' where id = '00000000-0000-0000-0000-0000000000b1';
select throws_ok(
  $$insert into public.snippets (owner_id, code) values ('00000000-0000-0000-0000-000000000051', 'x')$$,
  '42501', null, 'cannot create a snippet as someone else');
reset role;
select is((select code from public.snippets where id = '00000000-0000-0000-0000-0000000000b1'), 'void main() {}',
  'cannot edit someone else''s public snippet');
select tests.as_anon();
select throws_ok($$select title from public.snippets$$, '42501', null,
  'signed-out visitors cannot list snippets (R4: no enumeration of shared links)');

-- ITEM PROGRESS -------------------------------------------------------------
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select lives_ok(
  $$insert into public.item_progress (user_id, item_id, draft_code) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a1', 'draft')$$,
  'student saves a draft on a visible item');
select throws_ok(
  $$insert into public.item_progress (user_id, item_id, status) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a2', 'completed')$$,
  '42501', null, 'student cannot insert a completed status');
select throws_ok(
  $$update public.item_progress set status = 'completed' where user_id = '00000000-0000-0000-0000-000000000051'$$,
  '42501', null, 'student cannot mark an item completed');
select throws_ok(
  $$insert into public.item_progress (user_id, item_id, draft_code) values ('00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-0000000000a3', 'x')$$,
  '42501', null, 'student cannot touch an unreleased item');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*) from public.item_progress)::int, 1, 'course owner sees student progress');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.item_progress)::int, 0, 'another teacher does not');

-- STORAGE -------------------------------------------------------------------
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000051');
select is((select count(*) from storage.objects where bucket_id = 'course-materials')::int, 1,
  'enrolled student can read the course PDF');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('course-materials', 'courses/00000000-0000-0000-0000-0000000000c3/fake.pdf')$$,
  '42501', null, 'student cannot upload course materials');
select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-000000000051/me.png')$$,
  'user can upload into their own avatar folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-000000000057/me.png')$$,
  '42501', null, 'user cannot upload into someone else''s avatar folder');
reset role;
select tests.as_user('00000000-0000-0000-0000-000000000057');
select is((select count(*) from storage.objects where bucket_id = 'course-materials')::int, 0,
  'stranger cannot read private course materials');
reset role;
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('course-materials', 'courses/00000000-0000-0000-0000-0000000000c3/week2.pdf')$$,
  'course owner can upload materials');

select * from finish();
rollback;
