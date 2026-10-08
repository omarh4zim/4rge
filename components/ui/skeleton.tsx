/**
 * 4RGE Brutalist Skeleton Loader
 * A bordered block placeholder — NOT a spinner.
 * Pulse animation via CSS. respects prefers-reduced-motion.
 */

import * as React from 'react';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Width of the block. Defaults to "100%" */
  width?: string;
  /** Height of the block. Defaults to "1rem" */
  height?: string;
}

function Skeleton({
  className,
  width,
  height,
  style,
  ...props
}: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={[
        'border-2 border-[#262B38] bg-[#1A1E28]',
        'animate-pulse',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ width: width ?? '100%', height: height ?? '1rem', ...style }}
      {...props}
    />
  );
}

/** Preset: a full card skeleton */
function SkeletonCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        'border-2 border-[#262B38] bg-[#12151C] p-5 flex flex-col gap-3',
        '[box-shadow:var(--shadow-brutal)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <Skeleton height="1.25rem" width="60%" />
      <Skeleton height="0.875rem" width="90%" />
      <Skeleton height="0.875rem" width="75%" />
      <div className="flex gap-2 mt-2">
        <Skeleton height="2rem" width="6rem" />
        <Skeleton height="2rem" width="4rem" />
      </div>
    </div>
  );
}

/** Preset: a stat tile skeleton */
function SkeletonStat({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={[
        'border-2 border-[#262B38] bg-[#12151C] p-4 flex flex-col gap-2 items-center',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <Skeleton height="2rem" width="3rem" />
      <Skeleton height="0.75rem" width="4rem" />
    </div>
  );
}

export { Skeleton, SkeletonCard, SkeletonStat };
