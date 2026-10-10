import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The 4RGE mark: a 4 that is also an anvil. The 4's crossbar is the anvil
 * face with its horn and its stem runs down into the anvil's foot; the hot
 * upper stroke is metal being shaped, and the spark is where the hammer
 * struck. Next to it, the stencil-stamped name, like a maker's mark.
 */
export function Mark({ className }: { className?: string }) {
  // One gradient per instance, so a hidden copy never blanks a visible one.
  const heat = `${useId()}heat`;
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('size-7', className)}
    >
      <defs>
        <linearGradient id={heat} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-straw)' }} />
          <stop offset="0.4" style={{ stopColor: 'var(--color-ember-hot)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-ember)' }} />
        </linearGradient>
      </defs>
      {/* The hot upper half of the 4: its stem and diagonal stroke. */}
      <path
        fill={`url(#${heat})`}
        d="M18.6 3h5v11.2h-5zM18.6 3v5.9l-8.3 5.3H3.4z"
      />
      {/* The anvil: face and horn (the 4's crossbar), waist, foot. */}
      <path
        style={{ fill: 'var(--color-muted)' }}
        d="M2.6 14.2h26.6v4.6H11.2C6.8 18.8 4.1 17.4 2.6 14.2zM16.4 18.8h9.4l-2.2 3.9h-5zM18.6 22.7h5l4.6 4.3v2H13.9v-2z"
      />
      {/* The spark of the strike. */}
      <path
        style={{ fill: 'var(--color-straw)' }}
        d="M27.6 5.2l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"
      />
    </svg>
  );
}

export function Wordmark({
  className,
  size = 'md',
}: {
  className?: string;
  size?: 'md' | 'lg';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <Mark className={size === 'lg' ? 'size-10' : 'size-8'} />
      <span
        className={cn(
          'font-stamp leading-none tracking-[0.04em] text-text',
          size === 'lg' ? 'text-[34px]' : 'text-[26px]'
        )}
      >
        4RGE
      </span>
    </span>
  );
}
