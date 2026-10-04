'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/** Shared error state for route segments (CLAUDE.md: every screen has one). */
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
    <div className="mx-auto max-w-xl px-4 py-16">
      <div
        role="alert"
        className="border-2 border-danger bg-surface p-6 [box-shadow:6px_6px_0_var(--color-danger)]"
      >
        <AlertTriangle className="h-8 w-8 text-danger" aria-hidden />
        <h1 className="mt-4 text-xl font-black uppercase tracking-wider">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted">
          We couldn&apos;t load this page. It&apos;s probably a hiccup on our
          side or a dropped connection. Try again; if it keeps happening, come
          back in a few minutes.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-[10px] text-muted">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center gap-2 border-2 border-cyan bg-cyan px-5 font-mono text-xs font-bold uppercase tracking-widest text-black press-down focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center border-2 border-border px-5 font-mono text-xs font-bold uppercase tracking-widest text-text hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
