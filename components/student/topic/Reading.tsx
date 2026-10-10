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
 * What the student is looking at on a topic page, so the tutor can follow:
 * in step mode the lesson player pins the current step; when the whole
 * lesson is shown, the step on screen is measured while scrolling. Steps
 * are marked with `data-step="<index>"` and `data-focus="<what it is about>"`.
 * Any "ask the tutor" button hands the tutor a question through here.
 */

type Reading = {
  /** What the tutor offers help with (a section, an example), or null. */
  focus: string | null;
  /** While scrolling the whole lesson: the step on screen. */
  onScreen: number;
  /** Step mode pins the focus; undefined goes back to following the scroll. */
  pin: (focus: string | null | undefined) => void;
  /** A question waiting for the tutor (from an "ask the tutor" button). */
  pending: string | null;
  ask: (question: string) => void;
  takePending: () => void;
  /** The tutor sheet on screens without the tutor column. */
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
  /** Quick questions missed on this page: after two, the tutor offers help. */
  missed: number;
  noteMiss: () => void;
};

const ReadingContext = createContext<Reading | null>(null);

/** The line under the sticky bars where "what you're reading" is measured. */
const READ_LINE = 200;
/** Where the tutor sits beside the lesson (Tailwind xl). */
const WIDE = '(min-width: 1280px)';

export function ReadingProvider({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState<{
    index: number;
    focus: string | null;
  }>({ index: 0, focus: null });
  const [pinned, setPinned] = useState<string | null | undefined>(undefined);
  const [pending, setPending] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [missed, setMissed] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      let index = 0;
      let focus: string | null = null;
      for (const el of document.querySelectorAll<HTMLElement>('[data-step]')) {
        if (el.getClientRects().length === 0) continue; // hidden step
        if (el.getBoundingClientRect().top < READ_LINE) {
          index = Number(el.dataset.step);
          focus = el.dataset.focus || null;
        }
      }
      setScrolled((s) =>
        s.index === index && s.focus === focus ? s : { index, focus }
      );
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
  const noteMiss = useCallback(() => setMissed((m) => m + 1), []);
  const value = useMemo(
    () => ({
      focus: pinned !== undefined ? pinned : scrolled.focus,
      onScreen: scrolled.index,
      pin: setPinned,
      pending,
      ask,
      takePending,
      sheetOpen,
      setSheetOpen,
      missed,
      noteMiss,
    }),
    [pinned, scrolled, pending, ask, takePending, sheetOpen, missed, noteMiss]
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
