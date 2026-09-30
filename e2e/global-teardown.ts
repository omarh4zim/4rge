import { admin } from './helpers/users';

/**
 * Removes what the suite created on the local stack, so pgTAP (which expects
 * only its own fixtures) can run right after e2e. Courses first: they
 * reference their owner with on delete restrict.
 */
export default async function globalTeardown() {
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
    for (const u of mine) {
      const { error: e } = await admin.auth.admin.deleteUser(u.id);
      if (e) throw e;
    }
    if (data.users.length < 1000) break;
  }
}
