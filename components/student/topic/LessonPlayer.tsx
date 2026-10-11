'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  CircleDot,
  ListOrdered,
  PencilLine,
  Play,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import type { Level } from '@/components/ui/panel';
import { MissedDot, TutorDock } from '@/components/student/tutor/TutorDock';
import type { StepKind } from '@/lib/student/steps';
import { cn } from '@/lib/utils';
import { useReading } from './Reading';
import { TopicRail } from './TopicRail';

export type StepMeta = {
  kind: StepKind;
  /** Shown in the step list and on "Next: …" buttons. */
  label: string;
  /** What the tutor offers help with on this step, if anything. */
  focus: string | null;
};

type Tutor = {
  courseId: string;
  topicId: string;
  questionsLeft: number | null;
};

// ---------------------------------------------------------------------------
// Steps this browser has seen per topic, for the step list and "continue".
// A per-device convenience only (it can be empty in a private window).

type Seen = { seen: number[]; last: number };
const EMPTY: Seen = { seen: [], last: 0 };
const listeners = new Set<() => void>();
const cache = new Map<string, Seen>();

function readSeen(topicId: string): Seen {
  if (cache.has(topicId)) return cache.get(topicId)!;
  let value = EMPTY;
  try {
    const raw = window.localStorage.getItem(`4rge:steps:${topicId}`);
    if (raw) value = { ...EMPTY, ...(JSON.parse(raw) as Seen) };
  } catch {
    // Storage blocked: the list just shows no ticks.
  }
  cache.set(topicId, value);
  return value;
}

function markSeen(topicId: string, index: number) {
  const now = readSeen(topicId);
  if (now.last === index && now.seen.includes(index)) return;
  const next = {
    seen: now.seen.includes(index) ? now.seen : [...now.seen, index],
    last: index,
  };
  cache.set(topicId, next);
  try {
    window.localStorage.setItem(`4rge:steps:${topicId}`, JSON.stringify(next));
  } catch {
    // Ignore: progress through steps is a convenience.
  }
  listeners.forEach((l) => l());
}

function useSeen(topicId: string): Seen {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => readSeen(topicId),
    () => EMPTY
  );
}

// ---------------------------------------------------------------------------

/**
 * A topic, one step at a time (reports/Step by step coding lesson UX.md):
 * "Step 3 of 11" with a step list, Back and a Next button that names the
 * next step, one URL per step (?step=3) so Back in the browser works, and
 * "Read all" for revising the whole topic on one page. Nothing is locked.
 */
export function LessonPlayer({
  topicId,
  topicTitle,
  steps,
  panels,
  header,
  rail,
  tutor,
  nextTopic,
}: {
  topicId: string;
  topicTitle: string;
  steps: StepMeta[];
  panels: React.ReactNode[];
  header: React.ReactNode;
  rail: {
    classId: string;
    lectureLabel: string;
    lectureTitle: string;
    topics: { id: string; title: string; level: Level }[];
  };
  tutor: Tutor;
  /** Where the last step's button leads. */
  nextTopic: { href: string; title: string } | null;
}) {
  const params = useSearchParams();
  const { pin, onScreen, missed, setSheetOpen } = useReading();
  const seen = useSeen(topicId);
  const [listOpen, setListOpen] = useState(false);
  const article = useRef<HTMLDivElement>(null);
  const lastIndex = useRef<number | null>(null);

  const total = steps.length;
  const all = params.get('view') === 'all';
  const raw = params.get('step');
  const practiceAt = steps.findIndex((s) => s.kind === 'practice');
  const fromUrl =
    raw === 'practice' ? practiceAt : raw ? Number.parseInt(raw, 10) - 1 : 0;
  const index =
    Number.isInteger(fromUrl) && fromUrl >= 0 && fromUrl < total ? fromUrl : 0;
  const step = steps[index];

  function url(next: { step?: number; all?: boolean }) {
    const q = new URLSearchParams();
    if (next.all) q.set('view', 'all');
    else q.set('step', String((next.step ?? index) + 1));
    return `?${q.toString()}`;
  }
  function go(i: number) {
    if (i < 0 || i >= total) return;
    if (all) {
      document
        .getElementById(`step-${i + 1}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    window.history.pushState(null, '', url({ step: i }));
  }

  // A new step: record it, move to its top and put focus on its heading.
  useEffect(() => {
    if (all) return;
    markSeen(topicId, index);
    document.title = `Step ${index + 1} of ${total}: ${step.label} | ${topicTitle}`;
    if (lastIndex.current !== null && lastIndex.current !== index) {
      const top =
        (article.current?.getBoundingClientRect().top ?? 0) +
        window.scrollY -
        80;
      window.scrollTo({ top: Math.max(0, top) });
      article.current
        ?.querySelector<HTMLElement>(
          `[data-step="${index}"] [data-step-heading]`
        )
        ?.focus({ preventScroll: true });
    }
    lastIndex.current = index;
  }, [all, index, topicId, total, step.label, topicTitle]);

  // The tutor follows the step (or, when reading it all, the scroll).
  useEffect(() => {
    pin(all ? undefined : step.focus);
  }, [all, pin, step.focus]);

  const current = all ? onScreen : index;
  const resumeAt =
    !all && !raw && index === 0 && seen.last > 0 && seen.last < total
      ? seen.last
      : null;

  const stepList = (
    <ol className="space-y-0.5" aria-label="Steps in this topic">
      {steps.map((s, i) => {
        const here = i === current;
        const done = !here && seen.seen.includes(i);
        const Icon =
          s.kind === 'example'
            ? Play
            : s.kind === 'practice'
              ? PencilLine
              : null;
        return (
          <li key={i}>
            <button
              type="button"
              onClick={() => {
                setListOpen(false);
                go(i);
              }}
              aria-current={here ? 'step' : undefined}
              className={cn(
                'flex w-full items-start gap-2.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-[13px] leading-snug',
                here
                  ? 'bg-raised font-bold text-text'
                  : 'text-muted hover:bg-raised/60 hover:text-text'
              )}
            >
              <span
                className={cn(
                  'mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full border text-[10.5px] font-bold',
                  here
                    ? 'border-ember bg-ember text-bg'
                    : done
                      ? 'border-temper/60 text-temper'
                      : 'border-line text-faint'
                )}
                aria-hidden="true"
              >
                {done ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                {Icon && (
                  <Icon
                    className="mr-1 inline size-3 -translate-y-px"
                    aria-hidden="true"
                  />
                )}
                {s.label}
                {done && <span className="sr-only">, seen</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
  const railNode = (
    <TopicRail {...rail} currentId={topicId} current={stepList} />
  );

  return (
    <>
      <div className="mx-auto grid w-full max-w-[1920px] gap-x-10 px-4 sm:px-6 xl:grid-cols-[236px_minmax(0,1fr)_clamp(340px,25vw,480px)]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] self-start overflow-y-auto py-8 pr-1 xl:block">
          {railNode}
        </aside>

        <div ref={article} className="@container min-w-0 pt-6">
          {header}

          <div
            data-tour="progress"
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"
          >
            <p className="text-[14px] font-bold text-muted" aria-live="polite">
              {all ? 'The whole topic' : `Step ${index + 1} of ${total}`}
            </p>
            {!all && (
              <div
                className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-line"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-ember transition-[width] duration-300 motion-reduce:transition-none"
                  style={{ width: `${((index + 1) / total) * 100}%` }}
                />
              </div>
            )}
            <div
              className="ml-auto flex rounded-full border border-line p-0.5"
              role="group"
              aria-label="How to show this topic"
            >
              {[
                ['Step by step', false],
                ['Read all', true],
              ].map(([label, value]) => (
                <button
                  key={String(label)}
                  type="button"
                  aria-pressed={all === value}
                  onClick={() =>
                    window.history.pushState(
                      null,
                      '',
                      url({ all: value as boolean })
                    )
                  }
                  className={cn(
                    'min-h-9 rounded-full px-3.5 text-[13px] font-bold',
                    all === value
                      ? 'bg-raised text-text'
                      : 'text-muted hover:text-text'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {resumeAt !== null && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-straw/35 bg-straw/8 px-4 py-3 text-[14.5px]">
              <CircleDot className="size-4 text-straw" aria-hidden="true" />
              <span>
                You stopped at step {resumeAt + 1}:{' '}
                <span className="font-bold">{steps[resumeAt].label}</span>
              </span>
              <Button
                variant="steel"
                size="sm"
                className="ml-auto"
                onClick={() => go(resumeAt)}
              >
                Continue there
              </Button>
            </div>
          )}

          <div className={cn(all ? 'space-y-16' : 'mt-7')}>
            {panels.map((panel, i) => (
              <section
                key={i}
                id={`step-${i + 1}`}
                data-step={i}
                data-focus={steps[i].focus ?? ''}
                aria-label={`Step ${i + 1} of ${total}: ${steps[i].label}`}
                hidden={!all && i !== index}
                className={cn(
                  'scroll-mt-24',
                  all && i > 0 && 'border-t border-line pt-12',
                  all && i === 0 && 'mt-8'
                )}
              >
                {panel}
              </section>
            ))}
          </div>

          {!all ? (
            <nav
              aria-label="Move through the steps"
              className="sticky bottom-0 z-20 -mx-4 mt-12 border-t border-line bg-bg/92 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 xl:mx-0 xl:px-0"
            >
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="px-2.5 sm:px-4"
                  onClick={() => go(index - 1)}
                  disabled={index === 0}
                  aria-label="Back to the previous step"
                >
                  <ChevronLeft aria-hidden="true" />
                  <span className="hidden sm:inline">Back</span>
                </Button>
                <button
                  type="button"
                  onClick={() => setListOpen(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 text-[14px] font-bold text-muted hover:bg-raised hover:text-text xl:hidden"
                >
                  <ListOrdered className="size-4" aria-hidden="true" />
                  {index + 1}/{total}
                  <span className="sr-only">: show all steps</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  aria-label="Ask the tutor"
                  className="relative inline-flex size-11 items-center justify-center rounded-[var(--radius-md)] text-tutor hover:bg-tutor/10 xl:hidden"
                >
                  <Sparkles className="size-5" aria-hidden="true" />
                  <MissedDot show={missed >= 2} className="right-1 top-1" />
                </button>
                {index < total - 1 ? (
                  <Button
                    variant="heat"
                    className="ml-auto min-w-0 flex-1 shrink sm:max-w-[70%] sm:flex-none"
                    onClick={() => go(index + 1)}
                  >
                    <span className="truncate">
                      Next: {steps[index + 1].label}
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </Button>
                ) : nextTopic ? (
                  <Link
                    href={nextTopic.href}
                    className="ml-auto inline-flex min-h-11 min-w-0 flex-1 items-center gap-2 sm:max-w-[70%] sm:flex-none rounded-[var(--radius-md)] border border-line px-4 font-bold hover:border-line-strong"
                  >
                    <span className="truncate">{nextTopic.title}</span>
                    <ArrowRight
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                ) : null}
              </div>
            </nav>
          ) : (
            <div className="h-24" />
          )}
        </div>

        <aside
          aria-label="Tutor"
          className="sticky top-16 hidden h-[calc(100dvh-4rem)] self-start py-6 xl:block"
        >
          <TutorDock variant="column" {...tutor} />
        </aside>
      </div>

      <div className="xl:hidden">
        <TutorDock variant="sheet" floating={all} {...tutor} />
        <Dialog
          open={listOpen}
          onClose={() => setListOpen(false)}
          title="Steps"
          side="right"
        >
          <div className="p-5">{railNode}</div>
        </Dialog>
      </div>
    </>
  );
}
