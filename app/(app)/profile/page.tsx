import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/** /profile → your public profile at /u/[username]. */
export default async function ProfileRedirect() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single();
  redirect(
    profile?.username
      ? `/u/${encodeURIComponent(profile.username)}`
      : '/onboarding'
  );
}
