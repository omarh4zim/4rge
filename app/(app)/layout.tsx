/**
 * Authenticated App Layout
 * All routes under (app)/ are wrapped in the AppShell.
 * Profile data is fetched server-side here once, passed to AppShell.
 * Re-checks the doc 11 gates (session → confirmed email → onboarded) on the
 * server, so nothing under (app) renders for an incomplete account even if
 * the proxy is bypassed or misconfigured.
 */

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  if (!user.email_confirmed_at) redirect('/verify');

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      'username, avatar_url, total_xp, current_streak, account_type, onboarded_at'
    )
    .eq('id', user.id)
    .maybeSingle();

  if (!profile?.onboarded_at || !profile.username) redirect('/onboarding');

  return (
    <AppShell
      xp={profile.total_xp ?? 0}
      streak={profile.current_streak ?? 0}
      username={profile.username}
      avatarUrl={profile.avatar_url ?? ''}
      role={profile.account_type === 'teacher' ? 'teacher' : 'student'}
    >
      {children}
    </AppShell>
  );
}
