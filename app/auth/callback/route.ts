import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/courses';

  if (code) {
    const supabase = await createClient();
    const { error, data: sessionData } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const user = sessionData?.user;
      let finalRedirect = next;

      if (user) {
        const cookieStore = await cookies();
        const inviteToken = cookieStore.get('invite_token')?.value;

        // Check if a teacher invite token is pending redemption
        if (inviteToken) {
          try {
            const adminClient = createAdminClient();
            const { data: invite } = await adminClient
              .from('teacher_invites')
              .select('*')
              .eq('token', inviteToken)
              .single();

            if (
              invite &&
              !invite.used_at &&
              new Date(invite.expires_at) > new Date() &&
              (!invite.email || invite.email.toLowerCase() === user.email?.toLowerCase())
            ) {
              await adminClient
                .from('profiles')
                .update({ role: 'teacher' })
                .eq('id', user.id);

              await adminClient
                .from('teacher_invites')
                .update({
                  used_by: user.id,
                  used_at: new Date().toISOString(),
                })
                .eq('token', inviteToken);

              cookieStore.delete('invite_token');
              return NextResponse.redirect(`${origin}/faculty`);
            }
          } catch (e) {
            console.error('Error redeeming invite token in callback:', e);
          }
        }

        // Inspect profiles table
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('username, role')
          .eq('id', user.id)
          .single();

        if (profileError && profileError.code === 'PGRST116') {
          // Provision new profile
          const meta = user.user_metadata || {};
          await supabase.from('profiles').insert({
            id: user.id,
            email: user.email,
            display_name: meta.full_name || meta.name || '',
            avatar_url: meta.avatar_url || '',
            role: 'student',
            total_xp: 0,
            streak_count: 0,
            level: 1,
          });
          finalRedirect = '/dashboard';
        } else if (profile?.role === 'teacher') {
          finalRedirect = '/faculty';
        } else if (!profile?.username) {
          finalRedirect = '/dashboard';
        }
      }

      // Cleanly redirect to the intended page
      return NextResponse.redirect(`${origin}${finalRedirect}`);
    } else {
      console.error('Error exchanging code for session:', error.message);
    }
  }

  // Fallback to error page or home page if something went wrong
  return NextResponse.redirect(`${origin}/?error=auth-callback-failed`);
}
