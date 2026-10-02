/**
 * Authenticated app layout: the doc 11 gates are re-checked on the server
 * (requireOnboardedUser), then the page renders inside the app shell.
 */

import { AppShell } from '@/components/layout/AppShell';
import { loadShell } from '@/lib/shell';
import { requireOnboardedUser } from '@/lib/auth/require-user';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, user, profile } = await requireOnboardedUser();
  const shell = await loadShell(supabase, user.id, profile);
  return <AppShell shell={shell}>{children}</AppShell>;
}
