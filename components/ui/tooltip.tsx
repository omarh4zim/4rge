import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Small hint on hover or keyboard focus (CSS only). The text is also exposed
 * to screen readers through aria-describedby on the trigger's wrapper.
 */
function Tooltip({
  content,
  children,
  side = 'top',
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}) {
  const id = React.useId();
  return (
    <span className="group/tip relative inline-flex" aria-describedby={id}>
      {children}
      <span
        id={id}
        role="tooltip"
        className={cn(
          'pointer-events-none absolute left-1/2 z-50 w-max max-w-64 -translate-x-1/2 rounded-[var(--radius-sm)] border border-line bg-raised px-2.5 py-1.5 text-[12.5px] text-text opacity-0 shadow-[var(--shadow-raised)] transition-opacity duration-150',
          'group-hover/tip:opacity-100 group-focus-within/tip:opacity-100',
          side === 'top' ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]',
          className
        )}
      >
        {content}
      </span>
    </span>
  );
}

export { Tooltip };
