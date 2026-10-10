'use client';

import { useState } from 'react';
import { Presentation } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/**
 * "From slide 9" chips. Tapping one shows the text of the teacher's slide,
 * so a student can always check an explanation against the original.
 */
export function SlideRefs({
  numbers,
  slides,
  lectureLabel,
  className,
}: {
  numbers: number[];
  slides: { number: number; text: string }[];
  lectureLabel: string;
  className?: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const known = numbers.filter((n) => slides.some((s) => s.number === n));
  if (known.length === 0) return null;
  const slide = slides.find((s) => s.number === open);
  return (
    <div className={cn('mt-3 flex flex-wrap items-center gap-2', className)}>
      {known.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => setOpen(n)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-straw/35 bg-straw/8 px-3 text-[13px] font-bold text-[#ffe6a6] hover:border-straw/70"
        >
          <Presentation className="size-3.5" aria-hidden="true" />
          Slide {n}
        </button>
      ))}
      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={`${lectureLabel}, slide ${open ?? ''}`}
      >
        <div className="p-5">
          <p className="mb-3 text-[13px] text-muted">
            The text of your teacher&apos;s slide:
          </p>
          <pre className="whitespace-pre-wrap rounded-[var(--radius-md)] border border-line bg-[#0a101d] p-4 font-sans text-[15px] leading-relaxed">
            {slide?.text || '(This slide has no text, only pictures.)'}
          </pre>
        </div>
      </Dialog>
    </div>
  );
}
