import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AlertCircle } from 'lucide-react';

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function TeacherInvitePage({ params }: InvitePageProps) {
  const { token } = await params;

  if (!token) {
    return renderError('Invalid invite token.');
  }

  const adminClient = createAdminClient();

  // Validate invite
  const { data: invite, error } = await adminClient
    .from('teacher_invites')
    .select('*')
    .eq('token', token)
    .single();

  if (error || !invite) {
    return renderError('This invite link is invalid or has expired.');
  }

  if (invite.used_at) {
    return renderError('This invite token has already been redeemed.');
  }

  if (new Date(invite.expires_at) <= new Date()) {
    return renderError('This invite link has expired.');
  }

  // Check current session
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Redirect to login/signup with return URL
    redirect(`/login?next=/invite/teacher/${encodeURIComponent(token)}`);
  }

  // User is logged in: verify pre-bound email if specified
  if (invite.email && user.email?.toLowerCase() !== invite.email.toLowerCase()) {
    return renderError(
      `This invite was created for ${invite.email}. You are currently signed in as ${user.email}. Please switch accounts to redeem.`
    );
  }

  // Upgrade role to teacher & mark token redeemed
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
    .eq('token', token);

  redirect('/faculty');
}

function renderError(message: string) {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6 selection:bg-[#00F0FF] selection:text-black">
      <div className="w-full max-w-md bg-zinc-950 border-2 border-red-500 shadow-[8px_8px_0px_0px_rgba(239,68,68,1)] p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-red-500/20 border border-red-500 text-red-500">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-white uppercase tracking-wider font-mono">
            Invite Error
          </h1>
        </div>
        <p className="text-zinc-400 font-mono text-sm leading-relaxed mb-6">
          {message}
        </p>
        <div className="flex gap-4">
          <Link
            href="/login"
            className="flex-1 text-center py-2 px-4 bg-white text-black font-mono font-bold text-xs uppercase border-2 border-white hover:bg-[#00F0FF] hover:border-[#00F0FF] transition-colors"
          >
            Go to Login
          </Link>
          <Link
            href="/"
            className="flex-1 text-center py-2 px-4 bg-transparent text-zinc-400 font-mono text-xs uppercase border-2 border-zinc-800 hover:text-white hover:border-zinc-600 transition-colors"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
