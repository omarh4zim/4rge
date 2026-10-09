import Link from 'next/link';
import { Wordmark } from '@/components/brand/Wordmark';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden">
      <div className="heat-glow pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 opacity-60" />
      <header className="px-4 py-5 sm:px-10">
        <Link href="/" aria-label="4RGE home" className="rounded-md">
          <Wordmark />
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-start justify-center gap-6 px-4 pb-24 sm:px-10">
        <p className="font-stamp text-[clamp(96px,18vw,220px)] leading-none text-line-strong">
          404
        </p>
        <h1 className="max-w-xl text-[clamp(40px,6vw,64px)]">
          This page isn&apos;t here.
        </h1>
        <p className="max-w-md text-[17px] text-muted">
          The link may be old, or the class may not be open to you. Head back
          and pick up where you left off.
        </p>
        <Link
          href="/classes"
          className={cn(buttonVariants({ variant: 'heat', size: 'lg' }))}
        >
          Go to my classes
        </Link>
      </main>
    </div>
  );
}
