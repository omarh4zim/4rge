'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The class join code, big enough to read off a projector, with a copy button. */
export function CopyCode({
  code,
  enabled,
}: {
  code: string;
  enabled: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard?.writeText(code).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className={cn(
        'group inline-flex h-12 items-center gap-3 rounded-[var(--radius-md)] border px-4',
        enabled
          ? 'border-straw/40 bg-straw/8 hover:border-straw/70'
          : 'border-line bg-raised opacity-70'
      )}
      aria-label={`Join code ${code.split('').join(' ')}. Copy it.`}
    >
      <span className="text-[13px] text-muted">
        {enabled ? 'Join code' : 'Joining off'}
      </span>
      <span className="font-mono text-[20px] font-bold tracking-[0.18em] text-[#ffe6a6]">
        {code}
      </span>
      {copied ? (
        <Check className="size-4 text-temper" aria-hidden="true" />
      ) : (
        <Copy
          className="size-4 text-muted group-hover:text-text"
          aria-hidden="true"
        />
      )}
      <span className="sr-only" role="status">
        {copied ? 'Copied' : ''}
      </span>
    </button>
  );
}
