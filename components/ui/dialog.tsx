'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Modal on the native <dialog>: focus trap, Escape and the inert background
 * come from the browser. `side="right"` slides in as a sheet (tutor on phones).
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  side = 'center',
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  side?: 'center' | 'right' | 'bottom';
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={title}
      className={cn(
        'border border-line bg-surface p-0 text-text shadow-[var(--shadow-raised)] backdrop:bg-[#050913]/70 backdrop:backdrop-blur-[2px]',
        side === 'center' &&
          'm-auto w-[min(640px,calc(100vw-32px))] rounded-[var(--radius-xl)]',
        side === 'right' &&
          'my-0 ml-auto mr-0 h-dvh max-h-dvh w-[min(440px,100vw)] rounded-none border-y-0 border-r-0',
        side === 'bottom' &&
          'mx-0 mb-0 mt-auto max-h-[88dvh] w-full max-w-full rounded-t-[var(--radius-xl)] border-x-0 border-b-0',
        'open:motion-safe:animate-[rise-in_200ms_var(--ease-forge)]',
        className
      )}
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="flex items-center gap-3 border-b border-line px-5 py-3">
          <h2 className="text-[24px]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex size-10 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-text"
            aria-label="Close"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </dialog>
  );
}
