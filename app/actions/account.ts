'use server';

/**
 * Settings → Account (doc 11). Every action re-reads the session user on the
 * server; nothing trusts ids from the client.
 */

import { createClient as createPlainClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { consumeRateLimit } from '@/lib/auth/rate-limit';
import { passwordProblem } from '@/lib/auth/password';
import {
  codeSchema,
  emailSchema,
  usernameSchema,
  type FormState,
} from '@/lib/auth/schemas';

const TOO_MANY = 'Too many attempts. Wait a few minutes, then try again.';

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/settings');
  return { supabase, user };
}

/** True when the user can sign in with email + password (has an email identity). */
function hasPassword(user: {
  identities?: { provider: string }[] | null;
}): boolean {
  return (user.identities ?? []).some((i) => i.provider === 'email');
}

// ── Password ──────────────────────────────────────────────────────────────

export async function changePassword(input: {
  current?: string;
  next: string;
  confirm: string;
}): Promise<FormState> {
  const { supabase, user } = await requireUser();
  if (input.next !== input.confirm)
    return { fieldErrors: { confirm: "Passwords don't match." } };
  const weak = await passwordProblem(input.next, [
    user.email?.split('@')[0] ?? '',
  ]);
  if (weak) return { fieldErrors: { next: weak } };
  if (!(await consumeRateLimit('login', `settings:${user.id}`)))
    return { error: TOO_MANY };

  if (hasPassword(user)) {
    if (!input.current)
      return { fieldErrors: { current: 'Enter your current password.' } };
    // Check the current password on a throwaway client, so the real session
    // cookies aren't touched.
    const probe = createPlainClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: { persistSession: false, autoRefreshToken: false },
      }
    );
    const { error } = await probe.auth.signInWithPassword({
      email: user.email!,
      password: input.current,
    });
    if (error)
      return { fieldErrors: { current: "That isn't your current password." } };
    await probe.auth.signOut({ scope: 'local' });
  }

  const { error } = await supabase.auth.updateUser({ password: input.next });
  if (error) {
    if (error.code === 'same_password')
      return {
        fieldErrors: { next: 'That is your current password. Pick a new one.' },
      };
    console.error('changePassword failed:', error.code, error.message);
    return {
      error: "We couldn't change your password. Try again in a moment.",
    };
  }
  return {
    notice: hasPassword(user)
      ? 'Password changed.'
      : 'Password set. You can now sign in with your email too.',
  };
}

// ── Email ─────────────────────────────────────────────────────────────────

export async function requestEmailChange(newEmail: string): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = emailSchema.safeParse(newEmail);
  if (!parsed.success)
    return { fieldErrors: { email: parsed.error.issues[0].message } };
  if (parsed.data === user.email)
    return { fieldErrors: { email: "That's already your email." } };
  if (!(await consumeRateLimit('resend', `email-change:${user.id}`)))
    return { error: TOO_MANY };

  const { error } = await supabase.auth.updateUser({ email: parsed.data });
  if (error) {
    if (error.code === 'email_exists')
      return {
        fieldErrors: { email: "That email can't be used. Try another." },
      };
    if (error.code === 'over_email_send_rate_limit')
      return { error: 'Please wait a minute before asking for another code.' };
    console.error('requestEmailChange failed:', error.code, error.message);
    return {
      error: "We couldn't start the email change. Try again in a moment.",
    };
  }
  return {
    notice: `We sent a code to ${user.email} and another to ${parsed.data}.`,
  };
}

const confirmEmailSchema = z.object({
  newEmail: emailSchema,
  currentCode: codeSchema,
  newCode: codeSchema,
});

/** Secure email change: one code from each address (Supabase "double confirm"). */
export async function confirmEmailChange(input: {
  newEmail: string;
  currentCode: string;
  newCode: string;
}): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = confirmEmailSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { fieldErrors: { [String(issue.path[0])]: issue.message } };
  }
  if (!(await consumeRateLimit('verify', `email-change:${user.id}`)))
    return { error: TOO_MANY };

  const first = await supabase.auth.verifyOtp({
    email: user.email!,
    token: parsed.data.currentCode,
    type: 'email_change',
  });
  if (first.error)
    return {
      fieldErrors: {
        currentCode:
          "That code didn't work. Check the email sent to your current address.",
      },
    };
  const second = await supabase.auth.verifyOtp({
    email: parsed.data.newEmail,
    token: parsed.data.newCode,
    type: 'email_change',
  });
  if (second.error)
    return {
      fieldErrors: {
        newCode:
          "That code didn't work. Check the email sent to your new address.",
      },
    };

  revalidatePath('/settings');
  return { notice: `Your email is now ${parsed.data.newEmail}.` };
}

// ── Profile: type and username ─────────────────────────────────────────────

export async function setAccountType(
  type: 'student' | 'teacher' | 'self_learner'
): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = z.enum(['student', 'teacher', 'self_learner']).safeParse(type);
  if (!parsed.success) return { error: 'Pick an account type.' };
  const { error } = await supabase
    .from('profiles')
    .update({ account_type: parsed.data })
    .eq('id', user.id);
  if (error) {
    if (error.code === '42501') {
      return {
        error:
          'Archive or transfer your courses before switching away from Teacher.',
      };
    }
    console.error('setAccountType failed:', error.code, error.message);
    return {
      error: "We couldn't change your account type. Try again in a moment.",
    };
  }
  revalidatePath('/', 'layout');
  return { notice: 'Account type updated.' };
}

export async function changeUsername(username: string): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success)
    return { fieldErrors: { username: parsed.error.issues[0].message } };
  const { error } = await supabase
    .from('profiles')
    .update({ username: parsed.data })
    .eq('id', user.id);
  if (error) {
    if (error.code === '23505')
      return { fieldErrors: { username: 'That username is taken.' } };
    if (error.code === '23514')
      return { fieldErrors: { username: "That username isn't allowed." } };
    if (error.code === '42501')
      return {
        fieldErrors: {
          username: 'You can change your username once every 30 days.',
        },
      };
    console.error('changeUsername failed:', error.code, error.message);
    return {
      error: "We couldn't change your username. Try again in a moment.",
    };
  }
  revalidatePath('/', 'layout');
  return { notice: `You're now @${parsed.data}.` };
}

// ── Delete account ──────────────────────────────────────────────────────────

export async function deleteAccount(
  confirmUsername: string
): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .maybeSingle();
  if (
    !profile?.username ||
    confirmUsername.trim().toLowerCase() !==
      String(profile.username).toLowerCase()
  ) {
    return {
      fieldErrors: { confirm: 'Type your username exactly to confirm.' },
    };
  }

  // Courses and quests reference their owner (on delete restrict), so a
  // teacher must hand them over first (transfer arrives with the Teach area).
  const [{ count: courses }, { count: quests }] = await Promise.all([
    supabase
      .from('courses')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', user.id),
    supabase
      .from('quests')
      .select('id', { count: 'exact', head: true })
      .eq('author_id', user.id),
  ]);
  if ((courses ?? 0) > 0 || (quests ?? 0) > 0) {
    return {
      error:
        'You own courses or quests. Transfer or delete them before deleting your account.',
    };
  }

  const admin = createAdminClient();
  // Avatars live outside the cascade; remove this user's folder.
  const { data: files } = await admin.storage
    .from('avatars')
    .list(user.id, { limit: 100 });
  if (files?.length)
    await admin.storage
      .from('avatars')
      .remove(files.map((f) => `${user.id}/${f.name}`));

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error('deleteAccount failed:', error.message);
    return {
      error: "We couldn't delete your account. Try again, or contact support.",
    };
  }
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/?deleted=1');
}
