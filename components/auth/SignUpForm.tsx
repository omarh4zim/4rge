'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { signUp } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import { PasswordField } from '@/components/auth/PasswordField';
import { MIN_PASSWORD_LENGTH } from '@/lib/auth/password';
import type { FormState } from '@/lib/auth/schemas';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignUpForm({
  role = 'student',
}: {
  role?: 'student' | 'teacher';
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    signUp,
    {}
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  // Blur checks only fields the user typed in; empty ones are reported on
  // submit, so an error can't shift the layout under the pointer.
  const local: Record<string, string | null> = {
    email:
      touched.email && email && !EMAIL_RE.test(email.trim())
        ? 'Enter a valid email, like you@school.edu.'
        : null,
    password:
      touched.password && password && password.length < MIN_PASSWORD_LENGTH
        ? `Use at least ${MIN_PASSWORD_LENGTH} characters.`
        : null,
    confirm:
      touched.confirm && confirm && confirm !== password
        ? "Passwords don't match."
        : null,
  };
  const err = (k: string) => local[k] ?? state.fieldErrors?.[k] ?? null;

  useEffect(() => {
    const first = ['email', 'password', 'confirm', 'terms'].find(
      (k) => state.fieldErrors?.[k]
    );
    if (first)
      formRef.current?.querySelector<HTMLInputElement>(`#${first}`)?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-5" noValidate>
      <input type="hidden" name="role" value={role} />
      {state.error && <FormMessage>{state.error}</FormMessage>}

      <Field id="email" label="Email" error={err('email')}>
        <Input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={touch('email')}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          hasError={Boolean(err('email'))}
          aria-describedby={err('email') ? 'email-error' : undefined}
          required
        />
      </Field>

      <Field id="password" label="Password" error={err('password')}>
        <PasswordField
          id="password"
          name="password"
          value={password}
          onChange={setPassword}
          onBlur={touch('password')}
          autoComplete="new-password"
          hasError={Boolean(err('password'))}
          describedBy={err('password') ? 'password-error' : undefined}
          userInputs={[email.split('@')[0]]}
          meter
        />
      </Field>

      <Field id="confirm" label="Confirm password" error={err('confirm')}>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onBlur={touch('confirm')}
          autoComplete="new-password"
          hasError={Boolean(err('confirm'))}
          aria-describedby={err('confirm') ? 'confirm-error' : undefined}
          required
        />
      </Field>

      <div className="space-y-2">
        <label
          htmlFor="terms"
          className="flex cursor-pointer items-start gap-3 text-sm"
        >
          <input
            id="terms"
            name="terms"
            type="checkbox"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 cursor-pointer appearance-none border border-border bg-bg checked:border-cyan checked:bg-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
            aria-describedby={
              state.fieldErrors?.terms ? 'terms-error' : undefined
            }
            aria-invalid={Boolean(state.fieldErrors?.terms) || undefined}
          />
          <span>
            I agree to the{' '}
            <Link
              href="/terms"
              target="_blank"
              className="text-cyan underline underline-offset-4"
            >
              Terms
            </Link>{' '}
            and{' '}
            <Link
              href="/privacy"
              target="_blank"
              className="text-cyan underline underline-offset-4"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {state.fieldErrors?.terms && (
          <p id="terms-error" className="text-sm text-danger">
            {state.fieldErrors.terms}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={pending}
      >
        {pending ? 'Creating account…' : 'Create account'}
      </Button>
    </form>
  );
}
