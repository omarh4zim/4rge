import Link from 'next/link';
import { Wordmark } from '@/components/brand/Wordmark';
import { DemoTips } from '@/components/demo/DemoTips';
import { NavLinks } from './NavLinks';
import { UserMenu } from './UserMenu';

export type ShellUser = {
  username: string;
  avatarUrl: string;
  role: 'teacher' | 'student';
};

/**
 * The frame around every signed-in page: the maker's mark, where you can go
 * (students: their classes; teachers: their teaching), and the account menu.
 */
export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const links =
    user.role === 'teacher'
      ? [{ href: '/teach', label: 'Teaching' }]
      : [{ href: '/classes', label: 'My classes' }];
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-raised focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center gap-6 px-4 sm:px-6">
          <Link
            href={user.role === 'teacher' ? '/teach' : '/classes'}
            aria-label="4RGE home"
            className="rounded-md"
          >
            <Wordmark />
          </Link>
          <NavLinks links={links} />
          <div className="ml-auto">
            <UserMenu
              username={user.username}
              avatarUrl={user.avatarUrl}
              role={user.role}
            />
          </div>
        </div>
      </header>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <DemoTips />
    </div>
  );
}
