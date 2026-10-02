/**
 * Item pages (doc 05): the full nav is replaced by a slim header inside each
 * page (breadcrumb, XP pill, back link) to give the editor the space.
 * Same server-side gates as the (app) layout.
 */

import { requireOnboardedUser } from '@/lib/auth/require-user';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireOnboardedUser();
  return (
    <div className="min-h-screen bg-bg font-sans text-text">{children}</div>
  );
}
