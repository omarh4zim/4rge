import Link from 'next/link';
import { CODE_NOUN } from '@/lib/auth/codes';
import type { Metadata } from 'next';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { ForgotForm } from '@/components/auth/ForgotForm';

export const metadata: Metadata = { title: 'Forgot password | 4RGE' };

export default function ForgotPasswordPage() {
  return (
    <AuthPanel
      title="Forgot your password?"
      subtitle={`Enter your account email. We'll send ${CODE_NOUN} to reset it.`}
      footer={
        <>
          Remembered it?{' '}
          <Link
            href="/login"
            className="font-bold text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <ForgotForm />
    </AuthPanel>
  );
}
