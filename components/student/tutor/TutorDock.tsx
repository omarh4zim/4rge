'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { TutorPanel } from './TutorPanel';

/**
 * Tutor placement: a sticky side panel on wide screens; on smaller ones a
 * floating "Ask the tutor" button that opens it as a bottom sheet.
 */
export function TutorDock(props: React.ComponentProps<typeof TutorPanel>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="hidden xl:block">
        <div className="sticky top-24 h-[calc(100dvh-7rem)]">
          <TutorPanel {...props} className="h-full" />
        </div>
      </div>
      <div className="xl:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-30 inline-flex h-13 items-center gap-2 rounded-full border border-tutor/50 bg-[#1d1838] px-5 py-3.5 font-bold text-[#e5d8ff] shadow-[0_10px_30px_-8px_rgb(165_124_240/0.6)]"
        >
          <Sparkles className="size-5 text-tutor" aria-hidden="true" />
          Ask the tutor
        </button>
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title="Tutor"
          side="bottom"
        >
          <div className="h-[72dvh] p-3">
            {open && <TutorPanel {...props} className="h-full" />}
          </div>
        </Dialog>
      </div>
    </>
  );
}
