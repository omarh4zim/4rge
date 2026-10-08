/**
 * Authenticated app layout: the doc 11 gates are re-checked on the server
 * (requireOnboardedUser), then the page renders inside the app shell.
 */

import { AppShell } from '@/components/layout/AppShell';
import { requireOnboardedUser } from '@/lib/auth/require-user';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireOnboardedUser();
  return (
    <AppShell
      user={{
        username: profile.username,
        avatarUrl: profile.avatar_url ?? '',
        role: profile.account_type === 'teacher' ? 'teacher' : 'student',
      }}
    >
      {children}
    </AppShell>
  );
}
