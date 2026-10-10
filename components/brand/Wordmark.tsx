import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The 4RGE mark, "the strike": a steel hammer lands on a glowing bar lying
 * on the anvil and sparks fly. The hot bar is what is being forged (the
 * student's skill); the hammer is the practice. Next to it, the
 * stencil-stamped name, like a maker's mark.
 */
export function Mark({ className }: { className?: string }) {
  // One gradient per instance, so a hidden copy never blanks a visible one.
  const heat = `${useId()}heat`;
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('size-8', className)}
    >
      <defs>
        <linearGradient id={heat} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--color-straw)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--color-ember-hot)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-ember)' }} />
        </linearGradient>
      </defs>
      {/* The anvil: face and horn, waist, foot. */}
      <path
        style={{ fill: 'var(--color-muted)' }}
        d="M2.6 19.4H28.4V23.4H11.2C7.1 23.4 4.3 22 2.6 19.4ZM15.6 23.4H24.6L22.6 26.4H17.6ZM17.6 26.4H22.6L27.2 29.2V30.4H13V29.2Z"
      />
      {/* The glowing bar being forged. */}
      <rect
        x="9.2"
        y="16.7"
        width="14"
        height="2.8"
        rx="1.4"
        fill={`url(#${heat})`}
      />
      {/* The hammer, landing on the bar. */}
      <g transform="translate(15 10.4) rotate(-28)">
        <rect
          x="2.6"
          y="-1.55"
          width="13.6"
          height="3.1"
          rx="1.55"
          style={{ fill: 'var(--color-raw)' }}
        />
        <rect
          x="-3.4"
          y="-5.8"
          width="6.8"
          height="11.6"
          rx="1.4"
          style={{ fill: 'var(--color-text)' }}
        />
      </g>
      {/* Sparks from the strike. */}
      <path
        style={{ fill: 'var(--color-straw)' }}
        d="M26.4 10.5L27.21 12.39 29.1 13.2l-1.89.81L26.4 15.9l-.81-1.89L23.7 13.2l1.89-.81zM5.2 12.5L5.77 13.83 7.1 14.4l-1.33.57L5.2 16.3l-.57-1.33L3.3 14.4l1.33-.57z"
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
