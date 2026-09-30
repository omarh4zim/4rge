'use client';

import Link from 'next/link';
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { devSignIn, signIn } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormMessage } from '@/components/auth/AuthPanel';
import { PasswordField } from '@/components/auth/PasswordField';
import type { FormState } from '@/lib/auth/schemas';

export function LoginForm({
  next,
  showDevBypass,
}: {
  next?: string;
  showDevBypass: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    signIn,
    {}
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [devState, setDevState] = useState<FormState>({});
  const [devPending, startDev] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  // Empty fields are reported on submit, not on blur: an error appearing on
  // blur shifts the layout under the pointer (e.g. "Forgot password?").
  const errors = {
    identifier: state.fieldErrors?.identifier ?? null,
    password: state.fieldErrors?.password ?? null,
  };

  // Move focus to the first problem after a failed submit.
  useEffect(() => {
    if (state.fieldErrors || state.error) {
      const first = state.fieldErrors?.identifier ? 'identifier' : 'password';
      formRef.current?.querySelector<HTMLInputElement>(`#${first}`)?.focus();
    }
  }, [state]);

  return (
    <div className="space-y-5">
      <form ref={formRef} action={action} className="space-y-5" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        {state.error && <FormMessage>{state.error}</FormMessage>}

        <Field
          id="identifier"
          label="Email or username"
          error={errors.identifier}
        >
          <Input
            id="identifier"
            name="identifier"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            hasError={Boolean(errors.identifier)}
            aria-describedby={
              errors.identifier ? 'identifier-error' : undefined
            }
            required
            autoFocus
          />
        </Field>

        <Field
          id="password"
          label="Password"
          error={errors.password}
          aside={
            <Link
              href="/forgot-password"
              className="text-xs text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordField
            id="password"
            name="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            hasError={Boolean(errors.password)}
            describedBy={errors.password ? 'password-error' : undefined}
          />
        </Field>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={pending}
        >
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {showDevBypass && (
        <div className="space-y-2 border-2 border-dashed border-warning p-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            disabled={devPending}
            onClick={() => startDev(async () => setDevState(await devSignIn()))}
          >
            {devPending ? 'Signing in…' : 'Dev sign-in (local only)'}
          </Button>
          {devState.error && (
            <p className="text-xs text-warning">{devState.error}</p>
          )}
        </div>
      )}
    </div>
  );
}
