'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { completeLesson } from '@/app/actions/items';

/** "Mark as read" for lessons: server-side completion + XP (idempotent). */
export function MarkReadButton({
  itemId,
  completed,
  nextHref,
}: {
  itemId: string;
  completed: boolean;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [earned, setEarned] = useState<number | null>(null);
  const done = completed || earned !== null;

  return (
    <div className="space-y-3 border-t-2 border-border pt-6">
      {done ? (
        <div role="status" className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 border-2 border-green bg-green/10 px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-green">
            <Check className="h-4 w-4" aria-hidden />
            {earned ? `Read · +${earned} XP` : 'Read'}
          </span>
          {nextHref && (
            <Link
              href={nextHref}
              className="inline-flex h-11 items-center gap-2 border-2 border-cyan bg-cyan px-5 font-mono text-xs font-bold uppercase tracking-widest text-black press-down [box-shadow:var(--shadow-brutal-white)]"
            >
              Next <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const res = await completeLesson(itemId);
              if (res.error) return setError(res.error);
              setEarned(res.xpAwarded ?? 0);
              router.refresh();
            })
          }
        >
          {pending ? 'Saving…' : 'Mark as read'}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
