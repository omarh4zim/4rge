import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ProgressRing } from './ProgressRing';
import { safeCoverColor, type Progress } from '@/lib/courses/progress';

export type CourseCardData = {
  id: string;
  slug: string;
  title: string;
  codeLabel: string | null;
  description: string | null;
  term: string | null;
  coverColor: string | null;
  teacher: string | null;
  itemCount: number;
};

/**
 * Course card for the catalog and dashboard. `progress` = enrolled;
 * `action` replaces the default "Open" link (e.g. an Enroll button).
 */
export function CourseCard({
  course,
  progress,
  nextItem,
  action,
}: {
  course: CourseCardData;
  progress?: Progress | null;
  nextItem?: { title: string; href: string } | null;
  action?: React.ReactNode;
}) {
  const color = safeCoverColor(course.coverColor) ?? 'var(--color-cyan)';
  const href = `/courses/${encodeURIComponent(course.slug)}`;
  return (
    <article className="flex flex-col border-2 border-border bg-surface [box-shadow:var(--shadow-brutal)] transition-shadow hover:[box-shadow:var(--shadow-brutal-lg)]">
      <div
        className="h-2 border-b-2 border-border"
        style={{ background: color }}
        aria-hidden
      />
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {(course.codeLabel || course.term) && (
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
                {[course.codeLabel, course.term].filter(Boolean).join(' · ')}
              </p>
            )}
            <h3 className="mt-1 text-lg font-black leading-tight text-text">
              <Link
                href={href}
                className="hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
              >
                {course.title}
              </Link>
            </h3>
            {course.teacher && (
              <p className="mt-1 text-sm text-muted">with {course.teacher}</p>
            )}
          </div>
          {progress && (
            <ProgressRing
              percent={progress.percent}
              label={`${course.title} progress`}
            />
          )}
        </div>
        {course.description && (
          <p className="line-clamp-3 text-sm text-muted">
            {course.description}
          </p>
        )}
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          {progress
            ? `${progress.done} of ${progress.total} done`
            : `${course.itemCount} ${course.itemCount === 1 ? 'item' : 'items'}`}
        </p>
        {nextItem && (
          <Link
            href={nextItem.href}
            className="group flex items-center justify-between gap-2 border-2 border-border bg-bg px-3 py-2 text-sm hover:border-cyan"
          >
            <span className="min-w-0">
              <span className="block font-mono text-[10px] uppercase tracking-widest text-cyan">
                Next up
              </span>
              <span className="block truncate text-text">{nextItem.title}</span>
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-muted group-hover:text-cyan"
              aria-hidden
            />
          </Link>
        )}
        <div className="mt-auto pt-1">
          {action ?? (
            <Link
              href={href}
              className="inline-flex h-11 items-center gap-2 border-2 border-border px-4 font-mono text-xs font-bold uppercase tracking-widest text-text hover:border-cyan hover:text-cyan press-down"
            >
              {progress ? 'Continue' : 'View course'}{' '}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
