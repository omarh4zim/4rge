/**
 * Public pages that share the app's top bar (doc 11 gate 1: /courses and
 * /u/[username] are readable signed out). Signed-in, onboarded users get
 * their full shell; everyone else gets Log in / Sign up.
 */

import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { loadShell, type ShellData } from '@/lib/shell';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let shell: ShellData | null = null;
  if (user?.email_confirmed_at) {
    const { data: profile } = await supabase
      .from('profiles')
      .select(
        'username, avatar_url, total_xp, current_streak, account_type, onboarded_at'
      )
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.onboarded_at && profile.username) {
      shell = await loadShell(supabase, user.id, {
        ...profile,
        username: profile.username,
      });
    }
  }
  return <AppShell shell={shell}>{children}</AppShell>;
}
