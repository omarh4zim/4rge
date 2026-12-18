'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/states';

/** Shared error state for route segments (docs/RULES.md: every screen has one). */
export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16">
      <ErrorState
        title="This page didn't load"
        action={
          <>
            <Button variant="heat" onClick={reset}>
              <RotateCcw aria-hidden="true" /> Try again
            </Button>
            <Link
              href="/classes"
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] px-4 text-[14px] font-bold text-muted hover:bg-raised hover:text-text"
            >
              Go to my classes
            </Link>
          </>
        }
      >
        It&apos;s usually a dropped connection or a hiccup on our side. Try
        again; if it keeps happening, come back in a few minutes.
        {error.digest && (
          <span className="mt-2 block text-[12px] text-faint">
            Reference: {error.digest}
          </span>
        )}
      </ErrorState>
    </div>
  );
}
