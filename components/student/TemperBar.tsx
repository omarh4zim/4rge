import { cn } from '@/lib/utils';

/**
 * Progress as steel: tempered (got it) + glowing (learning) + raw (new).
 * Text alongside always says the numbers, so color is never the only signal.
 */
export function TemperBar({
  total,
  got,
  learning,
  className,
}: {
  total: number;
  got: number;
  learning: number;
  className?: string;
}) {
  const pct = (n: number) => (total > 0 ? `${(n / total) * 100}%` : '0%');
  return (
    <div
      className={cn(
        'flex h-2.5 w-full overflow-hidden rounded-full bg-line/70',
        className
      )}
      role="img"
      aria-label={`${got} of ${total} topics got, ${learning} in progress`}
    >
      <span
        className="h-full bg-[linear-gradient(90deg,var(--color-straw),var(--color-temper)_70%)]"
        style={{ width: pct(got) }}
      />
      <span
        className="h-full bg-ember shadow-[0_0_10px_rgb(255_106_43/0.6)]"
        style={{ width: pct(learning) }}
      />
    </div>
  );
}
