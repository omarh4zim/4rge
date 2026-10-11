'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  DEMO_KEY_COOKIE,
  DEMO_TIPS_COOKIE,
  demoConfig,
  isDemoToken,
  type DemoRole,
} from '@/lib/demo';
import { createClient } from '@/lib/supabase/server';

const TWO_WEEKS = 60 * 60 * 24 * 14;

/** Signs the visitor into the demo student or teacher account and opens its class. */
export async function enterDemo(
  token: string,
  role: DemoRole
): Promise<{ error: string }> {
  const config = demoConfig();
  if (!config || !isDemoToken(token))
    return { error: 'This demo link is not valid.' };
  const account = config.accounts[role];
  if (!account.email || !account.password)
    return { error: 'This demo is not set up yet.' };

  const supabase = await createClient();
  await supabase.auth.signOut();
  const { data, error } = await supabase.auth.signInWithPassword(account);
  if (error || !data.user)
    return { error: 'The demo account did not open. Try again in a minute.' };

  const jar = await cookies();
  jar.set(DEMO_TIPS_COOKIE, 'on', {
    path: '/',
    maxAge: TWO_WEEKS,
    sameSite: 'lax',
  });
  // Lets the visitor switch sides later without the link (server-only).
  jar.set(DEMO_KEY_COOKIE, token, {
    path: '/',
    maxAge: TWO_WEEKS,
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });

  // Open the account's class: the one it teaches, or the one it is enrolled in.
  if (role === 'teacher') {
    const { data: course } = await supabase
      .from('courses')
      .select('id')
      .eq('owner_id', data.user.id)
      .limit(1)
      .maybeSingle();
    redirect(course ? `/teach/${course.id}` : '/teach');
  }
  const { data: enrolled } = await supabase
    .from('enrollments')
    .select('course_id')
    .eq('user_id', data.user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();
  redirect(enrolled ? `/c/${enrolled.course_id}` : '/classes');
}

/** From inside the demo: the other side, using the key saved at entry. */
export async function switchDemoSide(
  role: DemoRole
): Promise<{ error: string }> {
  const token = (await cookies()).get(DEMO_KEY_COOKIE)?.value ?? '';
  return enterDemo(token, role);
}
