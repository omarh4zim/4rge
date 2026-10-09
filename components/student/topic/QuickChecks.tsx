'use client';

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { QuickCheck } from '@/lib/student/queries';
import { cn } from '@/lib/utils';
import { InlineCode } from '@/components/content/InlineCode';

/** Exam-style multiple choice to check understanding. Instant, no score kept. */
export function QuickChecks({ checks }: { checks: QuickCheck[] }) {
  return (
    <div className="space-y-5">
      {checks.map((c, i) => (
        <OneCheck key={i} check={c} index={i} />
      ))}
    </div>
  );
}

function OneCheck({ check, index }: { check: QuickCheck; index: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === check.answer;
  return (
    <fieldset className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
      <legend className="sr-only">Question {index + 1}</legend>
      <p className="text-[16.5px] font-bold">
        <InlineCode text={check.question} />
      </p>
      <div className="mt-4 grid gap-2">
        {check.choices.map((choice, i) => {
          const chosen = picked === i;
          const isAnswer = picked !== null && i === check.answer;
          return (
            <button
              key={i}
              type="button"
              aria-pressed={chosen}
              onClick={() => setPicked(i)}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-[var(--radius-md)] border px-4 py-2.5 text-left text-[15px] transition-colors',
                isAnswer
                  ? 'border-temper/60 bg-temper/12'
                  : chosen
                    ? 'border-danger/55 bg-danger/10'
                    : 'border-line bg-[#0a101d] hover:border-line-strong'
              )}
            >
              <span className="w-5 shrink-0" aria-hidden="true">
                {isAnswer ? (
                  <Check className="size-4 text-temper" />
                ) : chosen ? (
                  <X className="size-4 text-danger" />
                ) : null}
              </span>
              <span className="font-mono text-[14.5px]">{choice}</span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <p
          role="status"
          className={cn(
            'mt-4 text-[15px]',
            right ? 'text-[#cfdcff]' : 'text-[#ffd0d2]'
          )}
        >
          <span className="font-bold">{right ? 'Right. ' : 'Not quite. '}</span>
          <span className="text-muted">
            <InlineCode text={check.why} />
          </span>
        </p>
      )}
    </fieldset>
  );
}
