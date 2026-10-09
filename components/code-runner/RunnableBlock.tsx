'use client';

/**
 * A Dart/Flutter code block with a Run button. Clicking Run swaps the static
 * block for an inline, editable CodeRunner that compiles and runs it for
 * real. Edits are a scratch copy; nothing is saved.
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Play, X } from 'lucide-react';

const CodeRunner = dynamic(
  () => import('./CodeRunner').then((m) => m.CodeRunner),
  {
    ssr: false,
    loading: () => (
      <div className="h-[34rem] animate-pulse rounded-[var(--radius-md)] border border-line bg-surface motion-reduce:animate-none" />
    ),
  }
);

export function RunnableBlock({
  code,
  lang,
  children,
}: {
  code: string;
  lang: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="not-prose my-4">
      <div className="flex items-center justify-between rounded-t-[var(--radius-md)] border border-b-0 border-line bg-raised px-3 py-1">
        <span className="text-[12.5px] text-muted">{lang}</span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-bold text-ember-hot hover:bg-ember/10"
        >
          {open ? (
            <X className="size-3.5" aria-hidden />
          ) : (
            <Play className="size-3.5" aria-hidden />
          )}
          {open ? 'Close' : 'Run'}
        </button>
      </div>
      {open ? (
        <CodeRunner initialCode={code} compact autoRun />
      ) : (
        <div className="[&_pre]:!mt-0 [&_pre]:!rounded-t-none">{children}</div>
      )}
    </div>
  );
}
