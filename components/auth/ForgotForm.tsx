'use client';

import { useActionState, useState } from 'react';
import { forgotPassword } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import type { FormState } from '@/lib/auth/schemas';

export function ForgotForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    forgotPassword,
    {}
  );
  const [email, setEmail] = useState('');
  const err = state.fieldErrors?.email ?? null;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && <FormMessage>{state.error}</FormMessage>}
      <Field id="email" label="Email" error={err}>
        <Input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          hasError={Boolean(err)}
          aria-describedby={err ? 'email-error' : undefined}
          autoFocus
          required
        />
      </Field>
      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={pending}
      >
        {pending ? 'Sending…' : 'Send reset code'}
      </Button>
    </form>
  );
}
