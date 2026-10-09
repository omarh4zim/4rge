import type { Metadata } from 'next';
import Link from 'next/link';
import { Wordmark } from '@/components/brand/Wordmark';
import { ForTeachers } from '@/components/landing/ForTeachers';
import { Hero } from '@/components/landing/Hero';
import { Story } from '@/components/landing/Story';
import { buttonVariants } from '@/components/ui/button';
import { Notice } from '@/components/ui/states';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: { absolute: '4RGE · From slides to skill' },
};

async function homeFor(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('account_type, onboarded_at')
    .eq('id', data.user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) return '/onboarding';
  return profile.account_type === 'teacher' ? '/teach' : '/classes';
}

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const [home, sp] = await Promise.all([homeFor(), searchParams]);
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-4 px-4 sm:px-8">
          <Link href="/" aria-label="4RGE home" className="rounded-md">
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-2">
            {home ? (
              <Link
                href={home}
                className={cn(buttonVariants({ variant: 'heat', size: 'sm' }))}
              >
                Open 4RGE
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'sm' })
                  )}
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ variant: 'heat', size: 'sm' })
                  )}
                >
                  Join your class
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        {sp.deleted === '1' && (
          <div className="mx-auto max-w-[1320px] px-4 pt-4 sm:px-8">
            <Notice tone="success">
              Your account and its data were deleted.
            </Notice>
          </div>
        )}
        <Hero signedInHref={home} />
        <Story />
        <ForTeachers />
        <section className="relative isolate overflow-hidden">
          <div className="heat-glow pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-full opacity-70" />
          <div className="mx-auto flex w-full max-w-[1320px] flex-col items-start gap-8 px-4 py-28 sm:px-8">
            <h2 className="max-w-4xl text-[clamp(48px,8vw,112px)] leading-[0.9]">
              Got a class code? You&apos;re one minute away.
            </h2>
            <Link
              href={home ?? '/signup'}
              className={cn(buttonVariants({ variant: 'heat', size: 'lg' }))}
            >
              {home ? 'Open 4RGE' : 'Join your class'}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/60">
        <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-8 text-[14px] text-muted sm:px-8">
          <Wordmark className="opacity-80" />
          <span>
            Practice and tutoring for university Flutter and Dart courses.
          </span>
          <span className="ml-auto flex gap-5">
            <Link href="/privacy" className="hover:text-text">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-text">
              Terms
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
