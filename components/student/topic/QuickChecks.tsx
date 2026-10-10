'use client';

import { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import type { QuickCheck } from '@/lib/student/queries';
import { cn } from '@/lib/utils';
import { InlineCode } from '@/components/content/InlineCode';
import { useReading } from './Reading';

/** Exam-style multiple choice to check understanding. Instant, no score kept. */
export function QuickChecks({ checks }: { checks: QuickCheck[] }) {
  return (
    <div className="space-y-5">
      {checks.map((c, i) => (
        <CheckCard key={i} check={c} label={`Question ${i + 1}`} />
      ))}
    </div>
  );
}

/**
 * One question, answered from memory before the explanation appears
 * (retrieval practice with feedback). "Not sure" shows the answer without a
 * guess; the tutor can explain it another way, on request only.
 */
export function CheckCard({
  check,
  label,
}: {
  check: QuickCheck;
  label: string;
}) {
  const { ask, noteMiss } = useReading();
  // A choice index, or 'unsure' for "Not sure, show me".
  const [picked, setPicked] = useState<number | 'unsure' | null>(null);
  const answered = picked !== null;
  const right = picked === check.answer;

  function choose(i: number | 'unsure') {
    if (answered) return;
    setPicked(i);
    if (i !== check.answer) noteMiss();
  }

  return (
    <fieldset className="rounded-[var(--radius-lg)] border border-line bg-surface p-5">
      <legend className="sr-only">{label}</legend>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-[16.5px] font-bold">
        <InlineCode text={check.question} />
      </p>
      <div className="mt-4 grid gap-2">
        {check.choices.map((choice, i) => {
          const chosen = picked === i;
          const isAnswer = answered && i === check.answer;
          return (
            <button
              key={i}
              type="button"
              aria-pressed={chosen}
              aria-disabled={answered && !chosen}
              onClick={() => choose(i)}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-[var(--radius-md)] border px-4 py-2.5 text-left text-[15px] transition-colors motion-reduce:transition-none',
                isAnswer
                  ? 'border-temper/60 bg-temper/12'
                  : chosen
                    ? 'border-danger/55 bg-danger/10'
                    : answered
                      ? 'border-line bg-[#0a101d] opacity-60'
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
      {!answered && (
        <button
          type="button"
          onClick={() => choose('unsure')}
          className="mt-3 min-h-11 rounded-[var(--radius-md)] px-1 text-[14px] text-muted underline-offset-4 hover:text-text hover:underline"
        >
          Not sure, show me
        </button>
      )}
      {answered && (
        <div role="status" className="mt-4">
          <p
            className={cn(
              'text-[15px]',
              right ? 'text-[#cfdcff]' : 'text-[#ffd0d2]'
            )}
          >
            <span className="font-bold">
              {right
                ? 'Right. '
                : picked === 'unsure'
                  ? 'Here is the answer. '
                  : 'Not quite. '}
            </span>
            <span className="text-muted">
              <InlineCode text={check.why} />
            </span>
          </p>
          <button
            type="button"
            onClick={() =>
              ask(
                `Quick question: "${check.question}". ${
                  picked === 'unsure'
                    ? 'I was not sure.'
                    : `I answered "${check.choices[picked as number]}".`
                } The right answer is "${check.choices[check.answer]}". Explain why in simple words, another way than: ${check.why}`
              )
            }
            className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-tutor/35 bg-tutor/8 px-3 text-[13px] font-bold text-[#e5d8ff] hover:border-tutor/70"
          >
            <Sparkles className="size-3.5 text-tutor" aria-hidden="true" />
            Explain it another way
          </button>
        </div>
      )}
    </fieldset>
  );
}
