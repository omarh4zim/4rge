'use client';

import { CODE_LENGTH } from '@/lib/auth/codes';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { resetPassword } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import { OtpInput } from '@/components/auth/OtpInput';
import { PasswordField } from '@/components/auth/PasswordField';
import type { FormState } from '@/lib/auth/schemas';

export function ResetForm({ initialEmail }: { initialEmail: string }) {
  const [code, setCode] = useState('');
  const [state, action, pending] = useActionState<FormState, FormData>(
    async (prev, formData) => {
      const result = await resetPassword(prev, formData);
      if (result.fieldErrors?.code) setCode('');
      return result;
    },
    {}
  );
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [confirmTouched, setConfirmTouched] = useState(false);
  const f = state.fieldErrors ?? {};
  const confirmError =
    (confirmTouched && confirm && confirm !== password
      ? "Passwords don't match."
      : null) ??
    f.confirm ??
    null;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && <FormMessage>{state.error}</FormMessage>}

      <Field id="email" label="Email" error={f.email}>
        <Input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          hasError={Boolean(f.email)}
          required
        />
      </Field>

      <div className="space-y-2">
        <p
          className="font-mono text-xs font-bold uppercase tracking-widest text-text"
          id="code-label"
        >
          Reset code
        </p>
        <OtpInput
          value={code}
          onChange={setCode}
          hasError={Boolean(f.code)}
          label="Reset code"
          autoFocus={Boolean(initialEmail)}
        />
        {f.code && (
          <p id="code-error" role="alert" className="text-sm text-danger">
            {f.code}{' '}
            <Link
              href="/forgot-password"
              className="underline underline-offset-4"
            >
              Send a new code
            </Link>
          </p>
        )}
      </div>

      <Field id="password" label="New password" error={f.password}>
        <PasswordField
          id="password"
          name="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hasError={Boolean(f.password)}
          describedBy={f.password ? 'password-error' : undefined}
          userInputs={[email.split('@')[0]]}
          meter
        />
      </Field>

      <Field id="confirm" label="Confirm new password" error={confirmError}>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onBlur={() => setConfirmTouched(true)}
          autoComplete="new-password"
          hasError={Boolean(confirmError)}
          aria-describedby={confirmError ? 'confirm-error' : undefined}
          required
        />
      </Field>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={pending || code.length !== CODE_LENGTH}
      >
        {pending ? 'Saving…' : 'Set new password'}
      </Button>
    </form>
  );
}
