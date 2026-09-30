import Link from 'next/link';
import type { Metadata } from 'next';
import { AuthPanel, FormMessage } from '@/components/auth/AuthPanel';
import { LoginForm } from '@/components/auth/LoginForm';
import { OAuthButtons, OrDivider } from '@/components/auth/OAuthButtons';
import { getEnabledProviders } from '@/lib/auth/providers';
import { safeNext } from '@/lib/auth/safe-next';

export const metadata: Metadata = {
  title: 'Sign in | 4RGE',
  description: 'Sign in to 4RGE to keep learning Dart and Flutter.',
};

const ERRORS: Record<string, string> = {
  oauth:
    "That sign-in didn't finish. Try again, or use your email and password.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const next = params.next ? safeNext(params.next) : undefined;
  const providers = await getEnabledProviders();

  return (
    <AuthPanel
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          New here?{' '}
          <Link
            href="/signup"
            className="font-bold text-cyan underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan"
          >
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        {params.error && (
          <FormMessage>{ERRORS[params.error] ?? ERRORS.oauth}</FormMessage>
        )}
        <OAuthButtons enabled={providers} next={next} />
        <OrDivider />
        <LoginForm
          next={next}
          showDevBypass={process.env.NODE_ENV !== 'production'}
        />
      </div>
    </AuthPanel>
  );
}
