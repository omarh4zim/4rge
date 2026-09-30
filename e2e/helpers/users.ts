import { createClient } from '@supabase/supabase-js';
import { SERVICE_ROLE_KEY, SUPABASE_URL } from './env';

export const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const STRONG_PASSWORD = 'violet-kettle-orbit-47';

/** Unique per run so tests never collide (and rate-limit keys stay fresh). */
export function uniqueEmail(tag: string): string {
  return `e2e.${tag}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@test.local`;
}

export function uniqueUsername(tag: string): string {
  return `${tag}_${Math.floor(Math.random() * 1e8)}`.slice(0, 20);
}

type Profile = {
  username?: string;
  account_type?: 'student' | 'teacher' | 'self_learner';
  onboarded?: boolean;
  display_name?: string;
};

/** Creates a confirmed user (optionally already onboarded) via the admin API. */
export async function createUser(
  email: string,
  profile: Profile = {},
  password = STRONG_PASSWORD
) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');
  if (profile.username || profile.account_type || profile.onboarded) {
    const { error: e } = await admin
      .from('profiles')
      .update({
        username: profile.username,
        account_type: profile.account_type,
        display_name: profile.display_name,
        onboarded_at: profile.onboarded ? new Date().toISOString() : null,
      })
      .eq('id', data.user.id);
    if (e) throw e;
  }
  return data.user;
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** A published private course with a fresh join code, owned by a new teacher. */
export async function createPrivateCourse(title: string) {
  const teacher = await createUser(uniqueEmail('teacher'), {
    username: uniqueUsername('teach'),
    account_type: 'teacher',
    display_name: 'Dr. Test',
    onboarded: true,
  });
  const code = Array.from(
    { length: 8 },
    () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  ).join('');
  const slug = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const { data, error } = await admin
    .from('courses')
    .insert({
      owner_id: teacher.id,
      slug,
      title,
      visibility: 'private',
      status: 'published',
      join_code: code,
    })
    .select('id')
    .single();
  if (error) throw error;
  return { id: data.id as string, code, title, teacher };
}

/** A published public course (public needs an admin owner, doc 06). */
export async function createPublicCourse(title: string) {
  const owner = await createUser(uniqueEmail('admin'), {
    username: uniqueUsername('adm'),
    account_type: 'teacher',
    onboarded: true,
  });
  await admin.from('profiles').update({ is_admin: true }).eq('id', owner.id);
  const slug = `e2e-pub-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const { data, error } = await admin
    .from('courses')
    .insert({
      owner_id: owner.id,
      slug,
      title,
      visibility: 'public',
      status: 'published',
    })
    .select('id')
    .single();
  if (error) throw error;
  return { id: data.id as string, title };
}
