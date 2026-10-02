'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { submitQuiz } from '@/app/actions/items';
import type { Quiz, QuizResult } from '@/lib/items/quiz';

/**
 * Quiz (doc 12: answers stored server-side only). The server grades and
 * says which questions were right; it never sends the answer key.
 */
export function QuizForm({
  itemId,
  quiz,
  completed,
  nextHref,
}: {
  itemId: string;
  quiz: Quiz;
  completed: boolean;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [earned, setEarned] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const summaryRef = useRef<HTMLDivElement>(null);

  const unanswered = quiz.questions.filter(
    (q) => !answers[q.id]?.length
  ).length;

  function toggle(qid: string, cid: string, multiple: boolean) {
    setResult(null);
    setAnswers((prev) => {
      const cur = prev[qid] ?? [];
      const next = multiple
        ? cur.includes(cid)
          ? cur.filter((c) => c !== cid)
          : [...cur, cid]
        : [cid];
      return { ...prev, [qid]: next };
    });
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (unanswered > 0) {
          setError(`Answer every question first (${unanswered} left).`);
          return;
        }
        start(async () => {
          setError(null);
          const res = await submitQuiz(itemId, answers);
          if (res.error && !res.result) return setError(res.error);
          if (res.error) setError(res.error);
          setResult(res.result ?? null);
          setEarned(res.xpAwarded ?? 0);
          if (res.result?.passed) router.refresh();
          requestAnimationFrame(() => summaryRef.current?.focus());
        });
      }}
    >
      {completed && !result && (
        <p
          role="status"
          className="border-2 border-green bg-green/10 px-3 py-2 text-sm text-green"
        >
          You&apos;ve passed this quiz. You can take it again for practice (no
          extra XP).
        </p>
      )}
      <ol className="space-y-6">
        {quiz.questions.map((q, i) => {
          const verdict = result?.results[q.id];
          return (
            <li key={q.id}>
              <fieldset
                className={`border-2 p-4 ${
                  verdict === undefined
                    ? 'border-border'
                    : verdict
                      ? 'border-green'
                      : 'border-danger'
                } bg-surface`}
              >
                <legend className="px-1 text-sm font-bold text-text">
                  <span className="mr-2 font-mono text-muted">{i + 1}.</span>
                  {q.prompt}
                  {q.multiple && (
                    <span className="ml-2 font-mono text-[10px] uppercase text-muted">
                      (pick all that apply)
                    </span>
                  )}
                </legend>
                <div className="mt-2 space-y-2">
                  {q.choices.map((c) => {
                    const id = `${q.id}-${c.id}`;
                    const checked = answers[q.id]?.includes(c.id) ?? false;
                    return (
                      <label
                        key={c.id}
                        htmlFor={id}
                        className={`flex min-h-11 cursor-pointer items-center gap-3 border-2 px-3 py-2 text-sm ${
                          checked
                            ? 'border-cyan bg-cyan/10'
                            : 'border-border hover:border-muted'
                        }`}
                      >
                        <input
                          id={id}
                          type={q.multiple ? 'checkbox' : 'radio'}
                          name={q.id}
                          value={c.id}
                          checked={checked}
                          onChange={() => toggle(q.id, c.id, q.multiple)}
                          className="h-4 w-4 accent-[var(--color-cyan)]"
                        />
                        {c.text}
                      </label>
                    );
                  })}
                </div>
                {verdict !== undefined && (
                  <p
                    className={`mt-3 flex items-center gap-1.5 text-sm ${verdict ? 'text-green' : 'text-danger'}`}
                  >
                    {verdict ? (
                      <Check className="h-4 w-4" aria-hidden />
                    ) : (
                      <X className="h-4 w-4" aria-hidden />
                    )}
                    {verdict ? 'Correct' : 'Not quite. Have another look.'}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>

      {result && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="status"
          className={`border-2 p-4 focus:outline-none ${
            result.passed
              ? 'border-green bg-green/10 [box-shadow:var(--shadow-brutal-green)]'
              : 'border-amber bg-amber/10'
          }`}
        >
          <p className="font-mono text-sm font-black uppercase tracking-widest">
            {result.passed
              ? `${result.correct} / ${result.total} correct`
              : 'Not passed yet'}
          </p>
          <p className="mt-1 text-sm">
            {result.passed
              ? earned
                ? `Passed! +${earned} XP.`
                : 'Passed!'
              : 'Not yet. You need 70% to pass. Review the lesson and try again.'}
          </p>
          {result.passed && nextHref && (
            <Link
              href={nextHref}
              className="mt-3 inline-flex h-11 items-center gap-2 border-2 border-cyan bg-cyan px-5 font-mono text-xs font-bold uppercase tracking-widest text-black press-down"
            >
              Next <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? 'Checking…' : result ? 'Check again' : 'Check answers'}
      </Button>
    </form>
  );
}
