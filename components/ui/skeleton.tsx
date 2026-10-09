import * as React from 'react';
import { cn } from '@/lib/utils';

/** Loading placeholder: a steel block with a slow sheen (static when reduced motion). */
function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        'rounded-[var(--radius-md)] border border-line bg-raised',
        'bg-[linear-gradient(100deg,transparent_30%,rgb(255_255_255/0.05)_50%,transparent_70%)] bg-[length:200%_100%]',
        'motion-safe:animate-[sheen_1.6s_ease-in-out_infinite]',
        className
      )}
      {...props}
    />
  );
}

/** A page-level loading state with a heading block and N rows. */
function SkeletonPage({
  rows = 4,
  label = 'Loading',
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-8"
    >
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="space-y-3 pt-4">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    </div>
  );
}

export { Skeleton, SkeletonPage };
