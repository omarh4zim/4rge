'use client';

import { usePathname } from 'next/navigation';
import {
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react';
import { ArrowLeftRight, Lightbulb, X } from 'lucide-react';
import { switchDemoSide } from '@/app/actions/demo';
import { cn } from '@/lib/utils';

/**
 * Short guided tips for someone exploring the private demo (they entered
 * through /demo/<token>, which sets the cookie). Each page shows its tips
 * once, one small card at a time; the thing a tip talks about gets a
 * straw outline. "Turn off tips" ends them everywhere; a small Tips button
 * brings a page's tips back.
 */

type Target = { sel: string; text?: string };
type Tip = { title: string; body: string; target?: Target };
type Tour = { key: string; match: RegExp; tips: Tip[] };

const TOURS: Tour[] = [
  {
    key: 'class',
    match: /^\/c\/[^/]+$/,
    tips: [
      {
        title: 'The whole course, as a map',
        body: 'Each lecture of the course, split into topics. A student could pick any topic in any order; nothing is locked and nothing is graded.',
        target: { sel: 'section[aria-labelledby="topics-title"]' },
      },
      {
        title: 'Where each student stands',
        body: 'The small diamond on each topic shows New, Learning or Got it. It moves as the student practises, so they would see what to revise before the exam.',
      },
      {
        title: 'Try a topic',
        body: 'Continue opens the next topic to work on. Open one to see a lesson the way a student would.',
        target: { sel: 'a', text: 'Continue' },
      },
    ],
  },
  {
    key: 'topic',
    match: /^\/c\/[^/]+\/t\/[^/]+$/,
    tips: [
      {
        title: 'One idea per step',
        body: 'A lecture, rewritten from the slides as short steps. "Step 3 of 12", Back and Next: no long page to scroll through.',
        target: { sel: '[data-tour="progress"]' },
      },
      {
        title: 'A question right after each part',
        body: 'The student answers an exam-style question from memory, then reads why. The slide buttons open the original slide.',
      },
      {
        title: 'A tutor that stays on the course',
        body: 'It knows the step the student is on, explains it more simply or quizzes them, and never writes an exercise solution. It uses only the course material, with a daily question limit per student.',
        target: { sel: 'aside[aria-label="Tutor"]' },
      },
      {
        title: 'Read all, for revision',
        body: 'Before an exam, a student can see the whole topic on one page.',
        target: { sel: '[aria-label="How to show this topic"]' },
      },
    ],
  },
  {
    key: 'exercise',
    match: /^\/c\/[^/]+\/x\/[^/]+$/,
    tips: [
      {
        title: 'Practice with real code',
        body: 'A student writes Dart or Flutter here. Check compiles and runs it in the browser against hidden tests; nothing is judged by matching text.',
        target: { sel: 'button', text: 'Check' },
      },
      {
        title: 'A live phone',
        body: 'Flutter apps run on a phone beside the code, so the student sees the screen they built.',
        target: { sel: 'section[aria-label="Phone preview"]' },
      },
      {
        title: 'Help in small steps',
        body: 'Hints go from a nudge to the shape of the code. The tutor can see the code and the failed check, and still will not hand over the answer.',
        target: { sel: 'button', text: "I'm stuck" },
      },
    ],
  },
  {
    key: 'teach',
    match: /^\/teach\/[^/]+$/,
    tips: [
      {
        title: 'The class this week',
        body: 'Who practised, who is falling behind, the hardest topics, and the questions students asked the tutor, so a teacher would know what to go over again.',
        target: { sel: '[aria-label="This week"]' },
      },
      {
        title: 'The lectures',
        body: 'Each lecture stays a draft until the teacher publishes it, and every step can be read and edited. Every exercise here was checked by running its solution.',
        target: { sel: 'nav a', text: 'Lectures' },
      },
      {
        title: 'Students join with a code',
        body: 'A class is private: students could join only with the teacher’s code. The Students tab shows each student on each topic.',
        target: { sel: 'nav a', text: 'Students' },
      },
      {
        title: 'What do you think?',
        body: 'This is only a prototype. What seems useful, what is wrong, and what is missing for a course like this matters more to me than anything else here.',
      },
    ],
  },
  {
    key: 'lectures',
    match: /^\/teach\/[^/]+\/lectures$/,
    tips: [
      {
        title: 'From slides to topics',
        body: 'A lecture PDF, plus any class code, becomes topics with examples and exercises. The teacher reviews and publishes; drafts stay invisible to students.',
      },
    ],
  },
  {
    key: 'students',
    match: /^\/teach\/[^/]+\/students$/,
    tips: [
      {
        title: 'Every student, every topic',
        body: 'Levels, attempts and last activity per student, ready to export as CSV. Practice only: no marks are given.',
      },
    ],
  },
];

const COOKIE = '4rge_demo_tips';

function tipsOn(): boolean {
  return document.cookie.split('; ').some((c) => c === `${COOKIE}=on`);
}
function seenKey(key: string) {
  return `4rge:tips-seen:${key}`;
}
function wasSeen(key: string): boolean {
  try {
    return window.localStorage.getItem(seenKey(key)) === '1';
  } catch {
    return false;
  }
}
function markSeen(key: string) {
  try {
    window.localStorage.setItem(seenKey(key), '1');
  } catch {
    // Tips may show again; harmless.
  }
}

function findTarget(t: Target | undefined): HTMLElement | null {
  if (!t) return null;
  for (const el of document.querySelectorAll<HTMLElement>(t.sel)) {
    if (el.getClientRects().length === 0) continue;
    if (!t.text || el.textContent?.trim().startsWith(t.text)) return el;
  }
  return null;
}

const subscribeNever = () => () => {};

export function DemoTips() {
  const pathname = usePathname();
  const enabled = useSyncExternalStore(subscribeNever, tipsOn, () => false);
  const tour = TOURS.find((t) => t.match.test(pathname));
  // The open tour and step, per page; null shows only the Tips button.
  const [state, setState] = useState<{ key: string; step: number } | null>(
    null
  );
  const [off, setOff] = useState(false);
  const [switching, startSwitch] = useTransition();

  // Open a page's tips the first time it is visited (after it has painted).
  useEffect(() => {
    if (!enabled || off || !tour || wasSeen(tour.key)) return;
    const t = setTimeout(() => setState({ key: tour.key, step: 0 }), 900);
    return () => clearTimeout(t);
  }, [enabled, off, tour]);

  const open = state && tour && state.key === tour.key ? state : null;
  const tip = open ? tour!.tips[open.step] : null;

  // Outline what the tip is about.
  useEffect(() => {
    const el = findTarget(tip?.target);
    if (!el) return;
    const before = {
      outline: el.style.outline,
      offset: el.style.outlineOffset,
    };
    el.style.outline = '2px solid var(--color-straw)';
    el.style.outlineOffset = '4px';
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return () => {
      el.style.outline = before.outline;
      el.style.outlineOffset = before.offset;
    };
  }, [tip]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!enabled || off) return null;
  // The demo side the visitor is on, and the other one.
  const other = pathname.startsWith('/teach') ? 'student' : 'teacher';

  function close() {
    if (tour) markSeen(tour.key);
    setState(null);
  }
  function turnOff() {
    document.cookie = `${COOKIE}=off; path=/; max-age=${60 * 60 * 24 * 14}; samesite=lax`;
    setOff(true);
    setState(null);
  }

  const box = 'fixed bottom-24 left-3 z-50 xl:bottom-6 xl:left-6';

  const pill =
    'inline-flex h-10 items-center gap-2 rounded-full border bg-surface/95 px-4 text-[13.5px] font-bold shadow-[0_10px_30px_-12px_rgb(0_0_0/0.8)] backdrop-blur';
  if (!tour || !tip || !open)
    return (
      <div className={cn(box, 'flex gap-2')}>
        {tour && (
          <button
            type="button"
            onClick={() => setState({ key: tour.key, step: 0 })}
            className={cn(
              pill,
              'border-straw/40 text-[#ffe6a6] hover:border-straw/80'
            )}
          >
            <Lightbulb className="size-4" aria-hidden="true" /> Tips
          </button>
        )}
        <button
          type="button"
          disabled={switching}
          onClick={() =>
            startSwitch(async () => void (await switchDemoSide(other)))
          }
          className={cn(pill, 'border-line text-muted hover:text-text')}
        >
          <ArrowLeftRight className="size-4" aria-hidden="true" />
          {switching
            ? 'Opening…'
            : other === 'teacher'
              ? 'Teacher view'
              : 'Student view'}
        </button>
      </div>
    );

  const last = open.step === tour.tips.length - 1;
  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="demo-tip-title"
      className={cn(
        box,
        'w-[min(360px,calc(100vw-1.5rem))] rounded-[var(--radius-lg)] border border-straw/40 bg-surface p-4 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)]'
      )}
    >
      <div className="flex items-center gap-2">
        <Lightbulb className="size-4 text-straw" aria-hidden="true" />
        <p className="text-[12.5px] text-muted">
          Tip {open.step + 1} of {tour.tips.length}
        </p>
        <button
          type="button"
          onClick={close}
          aria-label="Close tips"
          className="ml-auto flex size-9 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-text"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <h2
        id="demo-tip-title"
        className="mt-1 font-display text-[22px] font-extrabold leading-tight"
      >
        {tip.title}
      </h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">
        {tip.body}
      </p>
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={turnOff}
          className="min-h-10 px-1 text-[13px] text-faint underline-offset-4 hover:text-text hover:underline"
        >
          Turn off tips
        </button>
        {open.step > 0 && (
          <button
            type="button"
            onClick={() => setState({ key: tour.key, step: open.step - 1 })}
            className="ml-auto min-h-10 rounded-[var(--radius-md)] px-3 text-[14px] font-bold text-muted hover:bg-raised hover:text-text"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            last ? close() : setState({ key: tour.key, step: open.step + 1 })
          }
          className={cn(
            'min-h-10 rounded-[var(--radius-md)] bg-straw px-4 text-[14px] font-bold text-bg hover:brightness-110',
            open.step === 0 && 'ml-auto'
          )}
        >
          {last ? 'Got it' : 'Next'}
        </button>
      </div>
    </section>
  );
}
