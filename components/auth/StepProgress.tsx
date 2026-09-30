import { Check } from 'lucide-react';

const STEPS = ['Account', 'Verify', 'Profile'] as const;

/** Signup → verify → onboarding progress bar (doc 11). `current` is 1-based. */
export function StepProgress({ current }: { current: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Sign-up progress">
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <li
              key={label}
              className="min-w-0"
              aria-current={active ? 'step' : undefined}
            >
              <div
                className={[
                  'h-2 border-2 transition-colors duration-200',
                  done
                    ? 'border-green bg-green'
                    : active
                      ? 'border-cyan bg-cyan'
                      : 'border-border bg-elevated',
                ].join(' ')}
              />
              <p
                className={[
                  'mt-2 flex items-center gap-1 truncate font-mono text-[11px] font-bold uppercase tracking-widest',
                  done ? 'text-green' : active ? 'text-cyan' : 'text-muted',
                ].join(' ')}
              >
                {done && (
                  <Check className="size-3 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">
                  {n}. {label}
                </span>
                {done && <span className="sr-only">(done)</span>}
              </p>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
