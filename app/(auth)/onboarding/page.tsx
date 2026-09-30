import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  OnboardingWizard,
  type PublicCourse,
} from '@/components/auth/OnboardingWizard';
import { usernameFromSource } from '@/lib/auth/username';

export const metadata: Metadata = { title: 'Set up your profile | 4RGE' };
export const dynamic = 'force-dynamic';

/** Onboarding (doc 11): shared by email and OAuth sign-ups. */
export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/onboarding');
  if (!user.email_confirmed_at) redirect('/verify');

  const [{ data: profile }, { data: courses }] = await Promise.all([
    supabase
      .from('profiles')
      .select('username, display_name, avatar_url, onboarded_at')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('courses')
      .select('id, title, description')
      .eq('visibility', 'public')
      .eq('status', 'published')
      .order('created_at'),
  ]);
  if (profile?.onboarded_at) redirect('/dashboard');

  // Pre-fill: GitHub handle, then other OAuth handles, then the email's local part.
  const meta = user.user_metadata ?? {};
  const suggestion =
    profile?.username ??
    usernameFromSource(meta.user_name) ??
    usernameFromSource(meta.preferred_username) ??
    usernameFromSource(user.email) ??
    '';

  return (
    <OnboardingWizard
      userId={user.id}
      initialUsername={suggestion}
      initialDisplayName={
        profile?.display_name ?? meta.full_name ?? meta.name ?? ''
      }
      oauthAvatarUrl={profile?.avatar_url ?? meta.avatar_url ?? null}
      publicCourses={(courses ?? []) as PublicCourse[]}
    />
  );
}
