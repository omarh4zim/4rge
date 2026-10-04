'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { useRunnerState } from './hooks';
import type { LogLine, Runner } from './runner';

const KIND_LABEL: Record<LogLine['kind'], string> = {
  stdout: '',
  stderr: 'Error',
  jserr: 'Runtime error',
  compile: 'Compile error',
  system: 'Note',
};

function Line({ line }: { line: LogLine }) {
  if (line.kind === 'stdout') {
    return (
      <div className="whitespace-pre-wrap break-words px-3 py-0.5 font-mono text-xs text-text">
        {line.text}
      </div>
    );
  }
  if (line.kind === 'system') {
    return (
      <div className="px-3 py-1 font-mono text-xs text-amber">{line.text}</div>
    );
  }
  return (
    <div className="mx-2 my-1.5 border-2 border-danger/70 bg-danger/5">
      <div className="flex items-center gap-2 border-b-2 border-danger/40 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-danger">
        {KIND_LABEL[line.kind]}
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap break-words px-2 py-1.5 font-mono text-xs text-text">
        {line.text}
      </pre>
      {line.translation && (
        <dl className="space-y-1 border-t-2 border-danger/40 px-2 py-1.5 text-xs">
          <div>
            <dt className="inline font-bold text-text">What this means: </dt>
            <dd className="inline text-muted">{line.translation.meaning}</dd>
          </div>
          <div>
            <dt className="inline font-bold text-text">What to try: </dt>
            <dd className="inline text-muted">{line.translation.tryThis}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

/** print() output and errors, each error with a plain-English line (doc 13 §3). */
export function Console({
  runner,
  collapsible = true,
  className = '',
}: {
  runner: Runner;
  collapsible?: boolean;
  className?: string;
}) {
  const logs = useRunnerState(runner, (s) => s.logs);
  const [open, setOpen] = useState(true);
  const body = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  // Follow new output unless the reader scrolled up.
  useEffect(() => {
    const el = body.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [logs]);

  return (
    <section
      aria-label="Console"
      className={`flex min-h-0 flex-col bg-bg ${className}`}
    >
      <div className="flex h-11 shrink-0 items-center gap-2 border-b-2 border-border px-3">
        <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-muted">
          Console
          {logs.length > 0 && (
            <span className="ml-2 text-text">{logs.length}</span>
          )}
        </h2>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => runner.clearConsole()}
            disabled={logs.length === 0}
            className="flex h-11 w-11 items-center justify-center text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-cyan disabled:opacity-40"
            aria-label="Clear console"
            title="Clear console"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
          {collapsible && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="flex h-11 w-11 items-center justify-center text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-cyan"
              aria-label={open ? 'Collapse console' : 'Expand console'}
            >
              {open ? (
                <ChevronDown className="h-4 w-4" aria-hidden />
              ) : (
                <ChevronUp className="h-4 w-4" aria-hidden />
              )}
            </button>
          )}
        </div>
      </div>
      <div
        ref={body}
        hidden={!open}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        data-testid="console"
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        className="min-h-0 flex-1 overflow-y-auto py-1"
      >
        {logs.length === 0 ? (
          <p className="px-3 py-2 text-xs text-muted">
            Output from print() and any errors show up here.
          </p>
        ) : (
          logs.map((l) => <Line key={l.id} line={l} />)
        )}
      </div>
    </section>
  );
}
