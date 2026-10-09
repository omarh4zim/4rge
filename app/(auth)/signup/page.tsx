import Link from 'next/link';
import type { Metadata } from 'next';
import { CODE_NOUN } from '@/lib/auth/codes';
import { AuthPanel } from '@/components/auth/AuthPanel';
import { OAuthButtons, OrDivider } from '@/components/auth/OAuthButtons';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { StepProgress } from '@/components/auth/StepProgress';
import { getEnabledProviders } from '@/lib/auth/providers';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a free 4RGE account for your Flutter and Dart class.',
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const [providers, sp] = await Promise.all([
    getEnabledProviders(),
    searchParams,
  ]);
  const teacher = sp.role === 'teacher';
  return (
    <AuthPanel
      title={teacher ? 'Set up your course' : 'Create your account'}
      subtitle={`Takes a minute. We'll email you ${CODE_NOUN} to confirm it's you.`}
      top={<StepProgress current={1} />}
      footer={
        <>
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-bold text-straw underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <OAuthButtons enabled={providers} />
        <OrDivider />
        <SignUpForm role={teacher ? 'teacher' : 'student'} />
      </div>
    </AuthPanel>
  );
}
