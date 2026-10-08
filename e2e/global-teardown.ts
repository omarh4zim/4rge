import { admin, E2E_CLASS_PREFIX } from './helpers/users';

/**
 * Removes what the suite created on the local stack, so pgTAP (which expects
 * only its own fixtures) can run right after e2e. Classes first: they
 * reference their owner with on delete restrict; their content cascades.
 */
export default async function globalTeardown() {
  const { data: classes } = await admin
    .from('courses')
    .select('id')
    .like('title', `${E2E_CLASS_PREFIX}%`);
  for (const { id } of classes ?? []) {
    const prefix = `courses/${id}`;
    const { data: lectures } = await admin.storage
      .from('course-materials')
      .list(`${prefix}/lectures`);
    for (const dir of lectures ?? []) {
      const { data: files } = await admin.storage
        .from('course-materials')
        .list(`${prefix}/lectures/${dir.name}`);
      if (files?.length)
        await admin.storage
          .from('course-materials')
          .remove(files.map((f) => `${prefix}/lectures/${dir.name}/${f.name}`));
    }
  }
  const { error: classError } = await admin
    .from('courses')
    .delete()
    .like('title', `${E2E_CLASS_PREFIX}%`);
  if (classError) throw classError;

  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw error;
    const mine = data.users.filter((u) =>
      /^e2e\..*@test\.local$/.test(u.email ?? '')
    );
    // Classes a test created through the UI (any title) still block deletion.
    if (mine.length) {
      const { error: ce } = await admin
        .from('courses')
        .delete()
        .in(
          'owner_id',
          mine.map((u) => u.id)
        );
      if (ce) throw ce;
    }
    for (const u of mine) {
      const { error: e } = await admin.auth.admin.deleteUser(u.id);
      if (e) throw e;
    }
    if (data.users.length < 1000) break;
  }
}
