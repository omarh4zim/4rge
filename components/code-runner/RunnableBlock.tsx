'use client';

/**
 * A Dart/Flutter code block in a lesson or material with a Run button (doc 13 §3,
 * doc 05 item viewer). Clicking Run swaps the static block for an inline, editable
 * CodeRunner that compiles and runs it for real. Edits here are a scratch copy;
 * nothing is saved.
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Play, X } from 'lucide-react';

const CodeRunner = dynamic(
  () => import('./CodeRunner').then((m) => m.CodeRunner),
  {
    ssr: false,
    loading: () => (
      <div className="h-[34rem] animate-pulse border-2 border-border bg-surface motion-reduce:animate-none" />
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
    <div className="my-4">
      <div className="flex items-center justify-between border-2 border-b-0 border-border bg-elevated px-3 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
          {lang}
        </span>
        {open ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex h-11 items-center gap-1.5 px-2 font-mono text-[10px] font-bold uppercase tracking-widest text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Close
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-11 items-center gap-1.5 border-2 border-cyan px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-cyan hover:bg-cyan hover:text-black focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <Play className="h-3.5 w-3.5" aria-hidden /> Run
          </button>
        )}
      </div>
      {open ? <CodeRunner initialCode={code} compact autoRun /> : children}
    </div>
  );
}
