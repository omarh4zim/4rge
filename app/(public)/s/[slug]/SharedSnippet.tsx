'use client';

import Link from 'next/link';
import { GitFork, ShieldCheck } from 'lucide-react';
import { CodeRunner } from '@/components/code-runner/CodeRunner';

export function SharedSnippet({
  slug,
  title,
  code,
  author,
  updatedAt,
}: {
  slug: string;
  title: string;
  code: string;
  author: string | null;
  updatedAt: string;
}) {
  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-border px-3 py-2">
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-mono text-sm font-black">{title}</h1>
          <p className="text-xs text-muted">
            Shared snippet
            {author && (
              <>
                {' '}
                by{' '}
                <Link
                  href={`/u/${author}`}
                  className="text-cyan underline-offset-2 hover:underline"
                >
                  @{author}
                </Link>
              </>
            )}
            {' · '}
            <time dateTime={updatedAt} suppressHydrationWarning>
              {new Date(updatedAt).toLocaleDateString()}
            </time>
          </p>
        </div>
        <Link
          href={`/sandbox?fork=${slug}`}
          className="inline-flex h-11 items-center gap-2 border-2 border-green bg-green px-4 font-mono text-xs font-bold uppercase tracking-widest text-black press-down [box-shadow:var(--shadow-brutal-green)] focus-visible:outline-2 focus-visible:outline-cyan"
        >
          <GitFork className="h-4 w-4" aria-hidden /> Fork
        </Link>
      </header>
      <p className="flex shrink-0 items-center gap-2 border-b-2 border-border bg-surface px-3 py-2 text-xs text-muted">
        <ShieldCheck className="h-4 w-4 shrink-0 text-cyan" aria-hidden />
        Someone else wrote this code. It only runs when you press Run, inside an
        isolated preview.
      </p>
      <CodeRunner
        initialCode={code}
        readOnly
        intel={false}
        snippetSlug={slug}
        snippetVersion={updatedAt}
        className="min-h-0 flex-1"
      />
    </div>
  );
}
