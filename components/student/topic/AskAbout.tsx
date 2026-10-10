'use client';

import { Sparkles } from 'lucide-react';
import { useReading } from './Reading';

/** Hands the tutor a question about one section of the lesson. */
export function AskAbout({ heading }: { heading: string }) {
  const { ask } = useReading();
  return (
    <button
      type="button"
      onClick={() =>
        ask(`Explain "${heading}" more simply, with a small example.`)
      }
      className="inline-flex h-11 items-center @4xl:h-9 gap-1.5 whitespace-nowrap rounded-full border border-tutor/35 bg-tutor/8 px-3 text-[13px] font-bold text-[#e5d8ff] hover:border-tutor/70"
    >
      <Sparkles className="size-3.5 text-tutor" aria-hidden="true" />
      Ask the tutor about this
    </button>
  );
}
