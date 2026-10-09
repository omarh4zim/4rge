import { cn } from '@/lib/utils';

/**
 * The 4RGE mark: an ingot seen from above, tempered from straw through ember
 * to blue (the same three states a topic goes through), next to the
 * stencil-stamped name, like a maker's mark struck into steel.
 */
export function Ingot({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('size-7', className)}
    >
      <defs>
        <linearGradient id="ingot-temper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5c451" />
          <stop offset="0.45" stopColor="#ff6a2b" />
          <stop offset="1" stopColor="#5e8bff" />
        </linearGradient>
      </defs>
      <path d="M16 2 30 16 16 30 2 16Z" fill="url(#ingot-temper)" />
      <path d="M16 7.5 24.5 16 16 24.5 7.5 16Z" fill="#0c1322" opacity="0.88" />
      <path d="M16 11.5 20.5 16 16 20.5 11.5 16Z" fill="url(#ingot-temper)" />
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
      <Ingot className={size === 'lg' ? 'size-9' : 'size-7'} />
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
