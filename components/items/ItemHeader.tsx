import Link from 'next/link';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { itemHref } from '@/lib/courses/load';
import { ItemKindIcon, KIND_LABEL } from '@/components/courses/ItemKindIcon';

/** Slim item header (doc 05): back link, breadcrumb, XP pill, prev/next. */
export function ItemHeader({
  courseSlug,
  courseTitle,
  moduleTitle,
  kind,
  title,
  xp,
  completed,
  prevId,
  nextId,
}: {
  courseSlug: string;
  courseTitle: string;
  moduleTitle: string;
  kind: string;
  title: string;
  xp: number;
  completed: boolean;
  prevId: string | null;
  nextId: string | null;
}) {
  const courseHref = `/courses/${encodeURIComponent(courseSlug)}`;
  const navBtn =
    'flex h-9 w-9 items-center justify-center border-2 border-border text-muted hover:border-cyan hover:text-cyan';
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b-2 border-border bg-bg px-3 md:px-4">
      <Link
        href={courseHref}
        className={navBtn}
        aria-label={`Back to ${courseTitle}`}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </Link>
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-muted">
          <li className="hidden truncate sm:block">
            <Link href={courseHref} className="hover:text-cyan">
              {courseTitle}
            </Link>
          </li>
          <li className="hidden sm:block" aria-hidden>
            /
          </li>
          <li className="hidden max-w-48 truncate md:block">{moduleTitle}</li>
          <li className="hidden md:block" aria-hidden>
            /
          </li>
          <li
            className="flex min-w-0 items-center gap-1.5 text-text"
            aria-current="page"
          >
            <ItemKindIcon kind={kind} className="h-3.5 w-3.5 shrink-0" />
            <span className="sr-only">{KIND_LABEL[kind] ?? kind}: </span>
            <span className="truncate">{title}</span>
          </li>
        </ol>
      </nav>
      {xp > 0 && (
        <span
          className={`flex h-9 shrink-0 items-center gap-1 border-2 px-2 font-mono text-xs font-bold ${
            completed ? 'border-green text-green' : 'border-amber text-amber'
          }`}
          aria-label={
            completed ? `Completed, ${xp} XP earned` : `Worth ${xp} XP`
          }
        >
          <Zap className="h-3.5 w-3.5" aria-hidden />
          {completed ? 'Done' : `+${xp}`}
        </span>
      )}
      <div className="flex shrink-0 gap-1">
        {prevId ? (
          <Link
            href={itemHref(courseSlug, prevId)}
            className={navBtn}
            aria-label="Previous item"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Link>
        ) : null}
        {nextId ? (
          <Link
            href={itemHref(courseSlug, nextId)}
            className={navBtn}
            aria-label="Next item"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : null}
      </div>
    </header>
  );
}
