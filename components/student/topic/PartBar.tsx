'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListTree } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useReading, type Part } from './Reading';

/**
 * Sticky bar over the lesson: the three parts of a topic (the one on screen
 * is marked), the lecture's topics on narrower screens, previous and next.
 */
export function PartBar({
  counts,
  prevHref,
  nextHref,
  topics,
}: {
  counts: { examples: number; practice: number };
  prevHref: string | null;
  nextHref: string | null;
  /** The topic list, shown in a sheet where there is no rail beside the lesson. */
  topics: React.ReactNode;
}) {
  const { part } = useReading();
  const [open, setOpen] = useState(false);
  const parts: [Part, string, number | null][] = [
    ['understand', 'Understand', null],
    ['examples', 'Examples', counts.examples],
    ['practice', 'Practice', counts.practice],
  ];
  const arrow =
    'flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-muted hover:bg-raised hover:text-text';
  return (
    <nav
      aria-label="Parts of this topic"
      className="sticky top-16 z-20 -mx-4 mt-8 flex items-center gap-1 border-b border-line bg-bg/90 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 xl:mx-0 xl:px-0"
    >
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Topics in this lecture"
        className={cn(arrow, 'xl:hidden')}
      >
        <ListTree className="size-[18px]" aria-hidden="true" />
      </button>
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {parts.map(([id, label, count]) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={part === id ? 'location' : undefined}
            className={cn(
              'shrink-0 whitespace-nowrap px-2.5 py-3.5 sm:px-3 text-[14.5px] font-bold transition-colors',
              part === id
                ? 'text-text [box-shadow:inset_0_-2px_0_var(--color-ember)]'
                : 'text-muted hover:text-text'
            )}
          >
            {label}
            {count !== null && (
              <span className="hidden sm:inline"> ({count})</span>
            )}
          </a>
        ))}
      </div>
      {prevHref ? (
        <Link
          href={prevHref}
          aria-label="Previous topic"
          className={cn(arrow, 'hidden sm:flex')}
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>
      ) : (
        <span
          className={cn(arrow, 'hidden opacity-30 sm:flex')}
          aria-hidden="true"
        >
          <ChevronLeft className="size-5" />
        </span>
      )}
      {nextHref ? (
        <Link
          href={nextHref}
          aria-label="Next topic"
          className={cn(arrow, 'hidden sm:flex')}
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </Link>
      ) : (
        <span
          className={cn(arrow, 'hidden opacity-30 sm:flex')}
          aria-hidden="true"
        >
          <ChevronRight className="size-5" />
        </span>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Topics"
        side="right"
      >
        <div className="p-5">{topics}</div>
      </Dialog>
    </nav>
  );
}
