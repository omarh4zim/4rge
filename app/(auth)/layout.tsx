import Link from 'next/link';
import { BrandPanel } from '@/components/auth/BrandPanel';

/**
 * Two-column auth layout (doc 05): brand panel left, form right. Shared by
 * login, signup, verify, forgot/reset and onboarding, so moving between them
 * never reloads the page chrome. The brand panel hides under 1024 px.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full bg-bg font-sans text-text selection:bg-cyan selection:text-black">
      <aside className="hidden flex-1 border-r-2 border-border bg-surface lg:block">
        <BrandPanel />
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-4 py-5 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
          >
            <span className="flex size-9 items-center justify-center border-2 border-transparent bg-cyan font-mono font-black text-black [box-shadow:var(--shadow-brutal-white)]">
              4R
            </span>
            <span className="font-mono text-xl font-black uppercase tracking-widest">
              4RGE
            </span>
          </Link>
        </header>
        <div className="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center sm:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
