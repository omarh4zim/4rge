import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/auth/safe-next';

/**
 * The only auth callback (OAuth return). Exchanges the code for a session,
 * then routes: not onboarded → /onboarding, otherwise → a validated `next`.
 * The profile row already exists (handle_new_user trigger); nothing is
 * inserted here.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextParam = searchParams.get('next');

  if (!code) return NextResponse.redirect(`${origin}/login?error=oauth`);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error('auth callback: code exchange failed:', error?.message);
    return NextResponse.redirect(`${origin}/login?error=oauth`);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at, account_type')
    .eq('id', data.user.id)
    .single();

  const home = profile?.account_type === 'teacher' ? '/teach' : '/dashboard';
  const target = profile?.onboarded_at
    ? safeNext(nextParam, home)
    : '/onboarding';
  return NextResponse.redirect(`${origin}${target}`);
}
