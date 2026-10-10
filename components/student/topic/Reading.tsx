'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

/**
 * Where the student is on a topic page: the part (Understand, Examples,
 * Practice) and the section on screen. The tutor follows it, and any
 * "Ask the tutor" button hands it a question.
 *
 * Parts are marked with `data-part`, sections with `data-section="Heading"`.
 */

export type Part = 'understand' | 'examples' | 'practice';

type Reading = {
  part: Part;
  section: string | null;
  /** A question waiting for the tutor (from an "Ask the tutor" button). */
  pending: string | null;
  ask: (question: string) => void;
  takePending: () => void;
  /** The tutor sheet on screens without the tutor column. */
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
};

const ReadingContext = createContext<Reading | null>(null);

/** The line under the sticky bars where "what you're reading" is measured. */
const READ_LINE = 180;
/** Where the tutor sits beside the lesson (Tailwind xl). */
const WIDE = '(min-width: 1280px)';

export function ReadingProvider({ children }: { children: React.ReactNode }) {
  const [part, setPart] = useState<Part>('understand');
  const [section, setSection] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      let partEl: HTMLElement | null = null;
      for (const el of document.querySelectorAll<HTMLElement>('[data-part]'))
        if (el.getBoundingClientRect().top < READ_LINE) partEl = el;
      // At the very bottom the last part is the one being read.
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      )
        partEl = document.querySelector<HTMLElement>('[data-part="practice"]');
      const nextPart = (partEl?.dataset.part ?? 'understand') as Part;
      // The section on screen, counted only inside that part.
      let nextSection: string | null = null;
      for (const el of (partEl ?? document).querySelectorAll<HTMLElement>(
        '[data-section]'
      ))
        if (el.getBoundingClientRect().top < READ_LINE)
          nextSection = el.dataset.section ?? null;
      setPart(nextPart);
      setSection(nextSection);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const ask = useCallback((q: string) => {
    setPending(q);
    if (!window.matchMedia(WIDE).matches) setSheetOpen(true);
  }, []);
  const takePending = useCallback(() => setPending(null), []);
  const value = useMemo(
    () => ({
      part,
      section,
      pending,
      ask,
      takePending,
      sheetOpen,
      setSheetOpen,
    }),
    [part, section, pending, ask, takePending, sheetOpen]
  );
  return (
    <ReadingContext.Provider value={value}>{children}</ReadingContext.Provider>
  );
}

export function useReading(): Reading {
  const r = useContext(ReadingContext);
  if (!r) throw new Error('useReading needs a ReadingProvider');
  return r;
}

/** True at the width where the tutor sits beside the lesson. */
export function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true
  );
}
