import Link from 'next/link';
import { CODE_LENGTH, CODE_TTL_MINUTES } from '@/lib/auth/codes';
import type { Metadata } from 'next';
import { getPendingEmail } from '@/app/actions/auth';
import { AuthPanel, FormMessage } from '@/components/auth/AuthPanel';
import { ResetForm } from '@/components/auth/ResetForm';

export const metadata: Metadata = { title: 'Reset password | 4RGE' };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const [email, { sent }] = await Promise.all([
    getPendingEmail(),
    searchParams,
  ]);
  return (
    <AuthPanel
      title="Set a new password"
      subtitle={`Enter the ${CODE_LENGTH}-digit code from your email and choose a new password.`}
      footer={
        <>
          No code?{' '}
          <Link
            href="/forgot-password"
            className="font-bold text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Send one
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        {sent && (
          <FormMessage tone="info">
            If an account exists for that email, we sent a code. It expires in{' '}
            {CODE_TTL_MINUTES} minutes. Check your spam folder too.
          </FormMessage>
        )}
        <ResetForm initialEmail={email ?? ''} />
      </div>
    </AuthPanel>
  );
}
