import Link from 'next/link';
import { UserDropdown } from './UserDropdown';

export type ShellUser = {
  username: string;
  avatarUrl: string;
  role: 'teacher' | 'student';
};

/** Interim app shell (V0). Replaced by the Forge shell in V1. */
export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center gap-6 border-b border-border px-4">
        <Link href={user.role === 'teacher' ? '/teach' : '/classes'}>4RGE</Link>
        <nav className="flex gap-4 text-sm">
          {user.role === 'teacher' ? (
            <Link href="/teach">Teach</Link>
          ) : (
            <Link href="/classes">Classes</Link>
          )}
          <Link href="/settings">Settings</Link>
        </nav>
        <div className="ml-auto">
          <UserDropdown avatarUrl={user.avatarUrl} handle={user.username} />
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
