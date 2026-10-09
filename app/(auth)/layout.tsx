import Link from 'next/link';
import { Wordmark } from '@/components/brand/Wordmark';
import { BrandPanel } from '@/components/auth/BrandPanel';

/**
 * Auth layout: the form on the left where the eye starts, the forge on the
 * right (hidden under 1024 px). Shared by login, signup, verify,
 * forgot/reset and onboarding, so moving between them keeps the chrome.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full">
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center px-4 py-5 sm:px-10">
          <Link href="/" aria-label="4RGE home" className="rounded-md">
            <Wordmark />
          </Link>
        </header>
        <div className="flex flex-1 items-start justify-center px-4 pb-14 pt-4 sm:items-center sm:px-10">
          {children}
        </div>
      </main>
      <aside className="relative hidden w-[44%] max-w-[680px] overflow-hidden border-l border-line bg-surface lg:block">
        <BrandPanel />
      </aside>
    </div>
  );
}
