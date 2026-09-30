'use client';

import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  MIN_PASSWORD_LENGTH,
  MIN_PASSWORD_SCORE,
  type Strength,
} from '@/lib/auth/password';

type Props = {
  id: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  autoComplete: 'current-password' | 'new-password';
  hasError?: boolean;
  describedBy?: string;
  /** Show the strength meter (sign-up / new password). */
  meter?: boolean;
  userInputs?: string[];
  disabled?: boolean;
};

const LEVELS = [
  { label: 'Very weak', bar: 'bg-danger', text: 'text-danger' },
  { label: 'Weak', bar: 'bg-danger', text: 'text-danger' },
  { label: 'Fair', bar: 'bg-warning', text: 'text-warning' },
  { label: 'Strong', bar: 'bg-green', text: 'text-green' },
  { label: 'Very strong', bar: 'bg-green', text: 'text-green' },
] as const;

export function PasswordField({
  id,
  name,
  value,
  onChange,
  onBlur,
  autoComplete,
  hasError,
  describedBy,
  meter,
  userInputs,
  disabled,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [strength, setStrength] = useState<Strength | null>(null);
  const inputsKey = (userInputs ?? []).join('|');

  useEffect(() => {
    if (!meter || !value) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const { passwordStrength } = await import('@/lib/auth/password');
      const s = await passwordStrength(
        value,
        inputsKey ? inputsKey.split('|') : []
      );
      if (!cancelled) setStrength(s);
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [value, meter, inputsKey]);

  const tooShort = value.length > 0 && value.length < MIN_PASSWORD_LENGTH;
  const shown = value && strength ? strength : null;
  const score = tooShort ? Math.min(shown?.score ?? 0, 1) : (shown?.score ?? 0);
  const level = LEVELS[score];
  const ok = !tooShort && score >= MIN_PASSWORD_SCORE;

  return (
    <div className="space-y-2">
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          hasError={hasError}
          aria-describedby={
            [describedBy, meter ? `${id}-strength` : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          disabled={disabled}
          className="pr-12"
          required
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-cyan"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      {meter && (
        <div id={`${id}-strength`} aria-live="polite" className="space-y-1">
          <div className="grid grid-cols-4 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-1.5 border border-border ${value && score >= n ? level.bar : 'bg-elevated'}`}
              />
            ))}
          </div>
          <p className="text-xs text-muted">
            {!value ? (
              `At least ${MIN_PASSWORD_LENGTH} characters. A few unrelated words work well.`
            ) : tooShort ? (
              <span className="text-danger">
                {MIN_PASSWORD_LENGTH - value.length} more character
                {MIN_PASSWORD_LENGTH - value.length === 1 ? '' : 's'} needed.
              </span>
            ) : (
              <>
                <span className={`font-bold ${level.text}`}>{level.label}</span>
                {!ok &&
                  (shown?.warning
                    ? ` · ${shown.warning}`
                    : ' · Add another word or two.')}
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
