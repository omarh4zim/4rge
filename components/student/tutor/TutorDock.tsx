'use client';

import { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { useReading, useWide } from '@/components/student/topic/Reading';
import { cn } from '@/lib/utils';
import { TutorPanel, type TutorHandle } from './TutorPanel';

type Props = Omit<
  React.ComponentProps<typeof TutorPanel>,
  'focus' | 'handleRef' | 'className' | 'nudge'
>;

/**
 * The tutor follows the student through the lesson: on wide screens it is a
 * column beside it; on smaller ones a sheet, opened from the floating "Ask
 * the tutor" button or from the lesson's own bar. Both know the step on
 * screen, take questions from "ask the tutor" buttons, and offer help after
 * two missed questions.
 */
export function TutorDock({
  variant,
  floating = true,
  ...props
}: Props & { variant: 'column' | 'sheet'; floating?: boolean }) {
  const { focus, pending, takePending, sheetOpen, setSheetOpen, missed } =
    useReading();
  const wide = useWide();
  const panel = useRef<TutorHandle>(null);
  const mine = variant === 'column' ? wide : !wide;

  // Hand a question from the lesson to whichever tutor is on screen.
  useEffect(() => {
    if (!pending || !mine || !panel.current) return;
    panel.current.ask(pending);
    takePending();
  }, [pending, mine, sheetOpen, takePending]);

  const tutor = (
    <TutorPanel
      {...props}
      focus={focus}
      nudge={
        missed >= 2 && focus
          ? `Go over "${focus}" with me again, slowly, with one small example.`
          : null
      }
      handleRef={panel}
      className="h-full"
    />
  );

  if (variant === 'column') return tutor;

  return (
    <>
      {floating && (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="fixed bottom-5 right-5 z-30 inline-flex h-13 items-center gap-2 rounded-full border border-tutor/50 bg-[#1d1838] px-5 py-3.5 font-bold text-[#e5d8ff] shadow-[0_10px_30px_-8px_rgb(165_124_240/0.6)]"
        >
          <Sparkles className="size-5 text-tutor" aria-hidden="true" />
          Ask the tutor
          <MissedDot show={missed >= 2} />
        </button>
      )}
      <Dialog
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Tutor"
        side="bottom"
      >
        <div className="h-[72dvh] p-3">{sheetOpen && tutor}</div>
      </Dialog>
    </>
  );
}

/** A small dot on a tutor button once two quick questions were missed. */
export function MissedDot({
  show,
  className,
}: {
  show: boolean;
  className?: string;
}) {
  if (!show) return null;
  return (
    <span
      className={cn(
        'absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-bg bg-ember',
        className
      )}
    >
      <span className="sr-only">
        : help is ready for the questions you missed
      </span>
    </span>
  );
}
