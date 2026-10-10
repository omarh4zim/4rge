import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { LevelMark, LEVEL_TEXT } from '@/components/ui/panel';
import type { Level } from '@/components/ui/panel';
import { cn } from '@/lib/utils';

/**
 * The lecture's topics, beside the lesson: where you are and how far you've
 * got. The current topic opens up to show `current` (its steps).
 */
export function TopicRail({
  classId,
  lectureLabel,
  lectureTitle,
  topics,
  currentId,
  current: inside,
}: {
  classId: string;
  lectureLabel: string;
  lectureTitle: string;
  topics: { id: string; title: string; level: Level }[];
  currentId: string;
  /** Shown under the current topic (the lesson's step list). */
  current?: React.ReactNode;
}) {
  const got = topics.filter((t) => t.level === 'got_it').length;
  return (
    <nav aria-label={`Topics in ${lectureLabel}`}>
      <Link
        href={`/c/${classId}`}
        className="inline-flex items-center gap-1.5 rounded-md text-[13px] text-muted hover:text-text"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        All lectures
      </Link>
      <p className="mt-5 font-display text-[22px] font-extrabold leading-none">
        {lectureLabel}
      </p>
      <p className="mt-1.5 text-[13px] leading-snug text-muted">
        {lectureTitle}
      </p>
      <p className="mt-2 text-[12.5px] text-faint">
        {got} of {topics.length} got
      </p>
      <ol className="mt-4 space-y-0.5">
        {topics.map((t) => {
          const current = t.id === currentId;
          return (
            <li key={t.id}>
              <Link
                href={`/c/${classId}/t/${t.id}`}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'flex items-start gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[13.5px] leading-snug',
                  current
                    ? 'bg-raised font-bold text-text shadow-[inset_2px_0_0_var(--color-ember)]'
                    : 'text-muted hover:bg-raised/60 hover:text-text'
                )}
              >
                <LevelMark level={t.level} size="sm" className="mt-1" />
                <span className="min-w-0">
                  {t.title}
                  <span className="sr-only">, {LEVEL_TEXT[t.level]}</span>
                </span>
              </Link>
              {current && inside && (
                <div className="mb-2 ml-3.5 mt-1 border-l border-line pl-2">
                  {inside}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
