import { cn } from '@/lib/utils';

const STEPS = ['Account', 'Confirm email', 'Profile'] as const;

/** Signup → verify → onboarding progress (doc 11). `current` is 1-based. */
export function StepProgress({ current }: { current: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Sign-up progress">
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < current;
          const active = n === current;
          return (
            <li
              key={label}
              aria-current={active ? 'step' : undefined}
              className="flex min-w-0 flex-1 flex-col gap-2"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'h-1.5 rounded-full',
                  done && 'bg-temper',
                  active && 'bg-ember shadow-[0_0_10px_rgb(255_106_43/0.7)]',
                  !done && !active && 'bg-line'
                )}
              />
              <span
                className={cn(
                  'truncate text-[13px] font-bold',
                  active ? 'text-text' : 'text-faint'
                )}
              >
                {label}
                {done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
