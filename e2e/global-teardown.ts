import { admin } from './helpers/users';

/**
 * Removes what the suite created on the local stack, so pgTAP (which expects
 * only its own fixtures) can run right after e2e. Courses first: they
 * reference their owner with on delete restrict.
 */
export default async function globalTeardown() {
  // xp_events.item_id has no cascade, so XP earned on e2e items goes first.
  const { data: e2eCourses } = await admin
    .from('courses')
    .select('id')
    .like('slug', 'e2e-%');
  const courseIds = (e2eCourses ?? []).map((c) => c.id);
  if (courseIds.length) {
    const { data: items } = await admin
      .from('course_items')
      .select('id, course_modules!inner(course_id)')
      .in('course_modules.course_id', courseIds);
    const itemIds = (items ?? []).map((i) => i.id);
    for (let i = 0; i < itemIds.length; i += 200) {
      const { error } = await admin
        .from('xp_events')
        .delete()
        .in('item_id', itemIds.slice(i, i + 200));
      if (error) throw error;
    }
    for (const id of courseIds) {
      const { data: files } = await admin.storage
        .from('course-materials')
        .list(`courses/${id}`);
      if (files?.length)
        await admin.storage
          .from('course-materials')
          .remove(files.map((f) => `courses/${id}/${f.name}`));
    }
  }

  const { error: courseError } = await admin
    .from('courses')
    .delete()
    .like('slug', 'e2e-%');
  if (courseError) throw courseError;

  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw error;
    const mine = data.users.filter((u) =>
      /^e2e\..*@test\.local$/.test(u.email ?? '')
    );
    // Quests reference their author without a cascade.
    if (mine.length) {
      const { error: qe } = await admin
        .from('quests')
        .delete()
        .in(
          'author_id',
          mine.map((u) => u.id)
        );
      if (qe) throw qe;
    }
    for (const u of mine) {
      const { error: e } = await admin.auth.admin.deleteUser(u.id);
      if (e) throw e;
    }
    if (data.users.length < 1000) break;
  }
}
