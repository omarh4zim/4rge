import Link from 'next/link';
import { CODE_NOUN, CODE_TTL_MINUTES } from '@/lib/auth/codes';
import type { Metadata } from 'next';
import { getPendingEmail } from '@/app/actions/auth';
import { AuthPanel, FormMessage } from '@/components/auth/AuthPanel';
import { StepProgress } from '@/components/auth/StepProgress';
import { VerifyForm } from '@/components/auth/VerifyForm';

export const metadata: Metadata = {
  title: 'Verify your email | 4RGE',
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ resent?: string }>;
}) {
  const [email, { resent }] = await Promise.all([
    getPendingEmail(),
    searchParams,
  ]);

  if (!email) {
    return (
      <AuthPanel title="Nothing to verify" top={<StepProgress current={2} />}>
        <div className="space-y-4 text-sm">
          <p className="text-muted">
            We don&apos;t have a sign-up waiting for a code in this browser. It
            may have expired after an hour.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="flex-1 border-2 border-cyan px-4 py-3 text-center font-mono text-xs font-bold uppercase tracking-widest text-cyan hover:bg-cyan hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
            >
              Sign up
            </Link>
            <Link
              href="/login"
              className="flex-1 border-2 border-border px-4 py-3 text-center font-mono text-xs font-bold uppercase tracking-widest text-text hover:border-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
            >
              Sign in
            </Link>
          </div>
        </div>
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title="Check your email"
      subtitle={
        <>
          We sent {CODE_NOUN} to{' '}
          <strong className="break-all text-text">{email}</strong>. Enter it
          below. It expires in {CODE_TTL_MINUTES} minutes.
        </>
      }
      top={<StepProgress current={2} />}
      footer={
        <>
          Wrong email?{' '}
          <Link
            href="/signup"
            className="font-bold text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Start over
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        {resent && (
          <FormMessage tone="info">
            Your email isn&apos;t confirmed yet, so we sent you a fresh code.
          </FormMessage>
        )}
        <VerifyForm />
      </div>
    </AuthPanel>
  );
}
