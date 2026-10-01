'use client';

import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { CODE_LENGTH } from '@/lib/auth/codes';

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Called once all digits are filled (e.g. to auto-submit). */
  onComplete?: (value: string) => void;
  length?: number;
  name?: string;
  hasError?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  label?: string;
};

/** Code input, one box per digit: auto-advance, backspace goes back, paste fills all boxes. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = CODE_LENGTH,
  name = 'code',
  hasError,
  disabled,
  autoFocus,
  label = 'Verification code',
}: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  function commit(next: string, focusIndex: number) {
    const clean = next.replace(/\D/g, '').slice(0, length);
    onChange(clean);
    refs.current[Math.min(focusIndex, length - 1)]?.focus();
    if (clean.length === length) onComplete?.(clean);
  }

  function handleInput(i: number, raw: string) {
    const typed = raw.replace(/\D/g, '');
    if (!typed) return;
    // A phone keyboard's autofill can drop the whole code into one box.
    const next = (
      value.slice(0, i) +
      typed +
      value.slice(i + typed.length)
    ).slice(0, length);
    commit(next, i + typed.length);
  }

  function handleKeyDown(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[i]) commit(value.slice(0, i) + value.slice(i + 1), i);
      else if (i > 0) commit(value.slice(0, i - 1) + value.slice(i), i - 1);
    } else if (e.key === 'ArrowLeft' && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowRight' && i < length - 1) {
      refs.current[i + 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    commit(pasted, pasted.length);
  }

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      <input type="hidden" name={name} value={value} />
      <div className="flex justify-between gap-1.5 sm:gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            onChange={(e) => handleInput(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            pattern="[0-9]*"
            maxLength={length}
            autoFocus={autoFocus && i === 0}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-invalid={hasError || undefined}
            className={[
              'h-12 w-full min-w-0 max-w-12 border-2 bg-bg text-center font-mono text-xl font-bold text-text sm:h-14 sm:max-w-14 sm:text-2xl',
              'transition-colors duration-150 focus:outline-none disabled:opacity-40',
              hasError
                ? 'border-danger'
                : d
                  ? 'border-cyan'
                  : 'border-border focus:border-cyan',
            ].join(' ')}
          />
        ))}
      </div>
    </fieldset>
  );
}
