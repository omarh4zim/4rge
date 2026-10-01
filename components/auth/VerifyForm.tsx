'use client';

import { CODE_LENGTH } from '@/lib/auth/codes';
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { resendSignupCode, verifySignup } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/auth/AuthPanel';
import { OtpInput } from '@/components/auth/OtpInput';
import type { FormState } from '@/lib/auth/schemas';

const COOLDOWN = 60;

export function VerifyForm() {
  const [code, setCode] = useState('');
  const [state, action, pending] = useActionState<FormState, FormData>(
    async (prev, formData) => {
      const result = await verifySignup(prev, formData);
      // A wrong code clears the boxes so the next attempt starts fresh.
      if (result.fieldErrors?.code) setCode('');
      return result;
    },
    {}
  );
  const [resend, setResend] = useState<FormState>({});
  const [resending, startResend] = useTransition();
  const [cooldown, setCooldown] = useState(COOLDOWN);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const codeError = state.fieldErrors?.code;

  return (
    <div className="space-y-5">
      <form ref={formRef} action={action} className="space-y-5" noValidate>
        {state.error && <FormMessage>{state.error}</FormMessage>}
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={() =>
            requestAnimationFrame(() => formRef.current?.requestSubmit())
          }
          hasError={Boolean(codeError)}
          disabled={pending}
          autoFocus
        />
        {codeError && (
          <p id="code-error" role="alert" className="text-sm text-danger">
            {codeError}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={pending || code.length !== CODE_LENGTH}
        >
          {pending ? 'Checking…' : 'Verify email'}
        </Button>
      </form>

      <div className="space-y-3 border-t-2 border-border pt-5 text-sm text-muted">
        <p>Didn&apos;t get it? Check your spam folder, or send a new code.</p>
        <Button
          type="button"
          variant="outline"
          size="md"
          className="w-full"
          disabled={cooldown > 0 || resending}
          onClick={() =>
            startResend(async () => {
              const r = await resendSignupCode();
              setResend(r);
              if (!r.error) setCooldown(COOLDOWN);
            })
          }
        >
          {resending
            ? 'Sending…'
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : 'Resend code'}
        </Button>
        {resend.notice && (
          <FormMessage tone="success">{resend.notice}</FormMessage>
        )}
        {resend.error && <FormMessage>{resend.error}</FormMessage>}
      </div>
    </div>
  );
}
