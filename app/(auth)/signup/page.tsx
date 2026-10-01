import Link from 'next/link';
import { CODE_NOUN } from '@/lib/auth/codes';
import type { Metadata } from 'next';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { OAuthButtons, OrDivider } from '@/components/auth/OAuthButtons';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { StepProgress } from '@/components/auth/StepProgress';
import { getEnabledProviders } from '@/lib/auth/providers';

export const metadata: Metadata = {
  title: 'Create account | 4RGE',
  description: 'Create a free 4RGE account to learn Dart and Flutter.',
};

export default async function SignUpPage() {
  const providers = await getEnabledProviders();
  return (
    <AuthPanel
      title="Create your account"
      subtitle={`Takes a minute. We'll email you ${CODE_NOUN} to confirm it's you.`}
      top={<StepProgress current={1} />}
      footer={
        <>
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-bold text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <OAuthButtons enabled={providers} />
        <OrDivider />
        <SignUpForm />
      </div>
    </AuthPanel>
  );
}
