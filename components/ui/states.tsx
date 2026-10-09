import * as React from 'react';
import { cn } from '@/lib/utils';
import { Panel } from './panel';

/**
 * Empty and error states. An empty screen says what to do next; an error
 * says what happened and how to fix it (docs/05-design.md §Voice).
 */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Panel
      className={cn(
        'flex flex-col items-start gap-3 border-dashed p-6 sm:p-8',
        className
      )}
    >
      {icon && <div className="text-faint [&_svg]:size-7">{icon}</div>}
      <h2 className="text-[28px]">{title}</h2>
      {children && (
        <div className="max-w-prose text-[15px] text-muted">{children}</div>
      )}
      {action && <div className="pt-2">{action}</div>}
    </Panel>
  );
}

export function ErrorState({
  title = "This didn't load",
  children,
  action,
  className,
}: {
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Panel
      role="alert"
      className={cn('border-danger/45 p-6 sm:p-8', className)}
    >
      <h2 className="text-[28px] text-[#ffd0d2]">{title}</h2>
      <div className="mt-2 max-w-prose text-[15px] text-muted">
        {children ?? 'Check your connection and try again.'}
      </div>
      {action && <div className="mt-5 flex flex-wrap gap-3">{action}</div>}
    </Panel>
  );
}

/** Inline notice for forms and panels. */
export function Notice({
  tone = 'info',
  children,
  className,
}: {
  tone?: 'info' | 'error' | 'success' | 'warn';
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-[var(--radius-md)] border px-3.5 py-2.5 text-[14px]',
        tone === 'info' && 'border-line bg-raised text-muted',
        tone === 'error' && 'border-danger/50 bg-danger/10 text-[#ffd0d2]',
        tone === 'success' && 'border-temper/50 bg-temper/10 text-[#cfdcff]',
        tone === 'warn' && 'border-straw/50 bg-straw/10 text-[#ffe6a6]',
        className
      )}
    >
      {children}
    </div>
  );
}
