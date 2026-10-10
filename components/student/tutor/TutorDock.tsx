'use client';

import { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { useReading, useWide } from '@/components/student/topic/Reading';
import { TutorPanel, type TutorHandle } from './TutorPanel';

type Props = Omit<
  React.ComponentProps<typeof TutorPanel>,
  'focus' | 'handleRef' | 'className'
>;

/**
 * The tutor follows the student down the page: on wide screens it is a
 * column that stays in view (the page puts it in a sticky aside); on
 * smaller ones a floating "Ask the tutor" button opens it as a sheet. Both
 * know the section on screen and take questions from "Ask the tutor"
 * buttons in the lesson.
 */
export function TutorDock({
  variant,
  ...props
}: Props & { variant: 'column' | 'sheet' }) {
  const { section, pending, takePending, sheetOpen, setSheetOpen } =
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
      focus={section}
      handleRef={panel}
      className="h-full"
    />
  );

  if (variant === 'column') return tutor;

  return (
    <>
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        className="fixed bottom-5 right-5 z-30 inline-flex h-13 items-center gap-2 rounded-full border border-tutor/50 bg-[#1d1838] px-5 py-3.5 font-bold text-[#e5d8ff] shadow-[0_10px_30px_-8px_rgb(165_124_240/0.6)]"
      >
        <Sparkles className="size-5 text-tutor" aria-hidden="true" />
        Ask the tutor
      </button>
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
