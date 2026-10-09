'use server';

/**
 * Auth server actions (doc 11). Every action validates with zod, applies the
 * doc 07 rate limit, and returns plain-language errors that never reveal
 * whether an account exists.
 */

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { clientIp, consumeRateLimit } from '@/lib/auth/rate-limit';
import { passwordProblem } from '@/lib/auth/password';
import { safeNext } from '@/lib/auth/safe-next';
import {
  codeSchema,
  emailSchema,
  fieldErrors,
  formObject,
  resetSchema,
  signInSchema,
  signUpSchema,
  type FormState,
} from '@/lib/auth/schemas';

const WRONG_LOGIN = 'Wrong email/username or password.';
const TOO_MANY = 'Too many attempts. Wait a few minutes, then try again.';
const BAD_CODE =
  "That code didn't work. It may be mistyped or expired. Check your latest email or send a new one.";

/** The email waiting for a code lives in an httpOnly cookie, not in the URL. */
const PENDING_EMAIL = 'pending_email';

async function setPendingEmail(email: string) {
  (await cookies()).set(PENDING_EMAIL, email, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60,
  });
}

export async function getPendingEmail(): Promise<string | null> {
  return (await cookies()).get(PENDING_EMAIL)?.value ?? null;
}

async function clearPendingEmail() {
  (await cookies()).delete(PENDING_EMAIL);
}

/**
 * Where a freshly signed-in user should land. Redirect straight there: a
 * redirect issued while rendering the target of an action's redirect
 * doesn't update the browser URL, so we can't rely on the gates here.
 */
async function destinationAfterSignIn(
  supabase: Awaited<ReturnType<typeof createClient>>,
  next?: string | null
): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return '/login';
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at, account_type')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) return '/onboarding';
  return safeNext(
    next,
    profile.account_type === 'teacher' ? '/teach' : '/classes'
  );
}

// ── Sign in ─────────────────────────────────────────────────────────────

export async function signIn(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = signInSchema.safeParse(formObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { identifier, password } = parsed.data;

  const ip = await clientIp();
  if (!(await consumeRateLimit('login', `${ip}:${identifier}`)))
    return { error: TOO_MANY };

  let email = identifier;
  if (!identifier.includes('@')) {
    const { data } = await createAdminClient().rpc('resolve_username_email', {
      p_username: identifier,
    });
    if (!data) return { error: WRONG_LOGIN };
    email = data;
  }
  if (!(await consumeRateLimit('account', email))) return { error: TOO_MANY };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Supabase checks the password before confirmation, so this doesn't leak.
    if (error.code === 'email_not_confirmed') {
      await setPendingEmail(email);
      await supabase.auth.resend({ type: 'signup', email });
      redirect('/verify?resent=1');
    }
    return { error: WRONG_LOGIN };
  }

  redirect(
    await destinationAfterSignIn(supabase, formData.get('next')?.toString())
  );
}

/** Dev-only shortcut. Never rendered in production, and refused here too. */
export async function devSignIn(): Promise<FormState> {
  if (process.env.NODE_ENV === 'production') return { error: 'Not available.' };
  const email = process.env.DEV_DEMO_EMAIL;
  const password = process.env.DEV_DEMO_PASSWORD;
  if (!email || !password) {
    return {
      error:
        'Set DEV_DEMO_EMAIL and DEV_DEMO_PASSWORD in .env.local to use the dev sign-in.',
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: `Dev sign-in failed: ${error.message}` };
  redirect(await destinationAfterSignIn(supabase));
}

// ── Sign up + verify ────────────────────────────────────────────────────

export async function signUp(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = signUpSchema.safeParse(formObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;

  const weak = await passwordProblem(password, [email.split('@')[0]]);
  if (weak) return { fieldErrors: { password: weak } };

  if (!(await consumeRateLimit('signup', await clientIp())))
    return { error: TOO_MANY };

  const supabase = await createClient();
  // Only a hint for onboarding's first step; the account type is chosen there.
  const intendedRole =
    formData.get('role') === 'teacher' ? 'teacher' : 'student';
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { intended_role: intendedRole } },
  });
  if (error) {
    if (error.code === 'weak_password')
      return { fieldErrors: { password: 'Choose a stronger password.' } };
    if (error.code === 'over_email_send_rate_limit') {
      return {
        error:
          "We can't send more emails right now. Try again in a few minutes.",
      };
    }
    console.error('signUp failed:', error.code, error.message);
    return { error: "We couldn't create your account. Try again in a moment." };
  }

  // An existing address gets the same screen (Supabase returns an obfuscated
  // user and sends nothing), so sign-up can't be used to probe emails.
  await setPendingEmail(email);
  redirect('/verify');
}

export async function verifySignup(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = await getPendingEmail();
  if (!email)
    return { error: 'Your sign-up session expired. Sign up or log in again.' };
  const code = codeSchema.safeParse(formData.get('code') ?? '');
  if (!code.success)
    return { fieldErrors: { code: code.error.issues[0].message } };

  if (!(await consumeRateLimit('verify', email))) return { error: TOO_MANY };

  const { error } = await (
    await createClient()
  ).auth.verifyOtp({ email, token: code.data, type: 'signup' });
  if (error) return { fieldErrors: { code: BAD_CODE } };

  await clearPendingEmail();
  redirect('/onboarding');
}

export async function resendSignupCode(): Promise<FormState> {
  const email = await getPendingEmail();
  if (!email)
    return { error: 'Your sign-up session expired. Sign up or log in again.' };
  if (!(await consumeRateLimit('resend', email))) return { error: TOO_MANY };
  const { error } = await (
    await createClient()
  ).auth.resend({ type: 'signup', email });
  if (error) {
    if (error.code === 'over_email_send_rate_limit')
      return { error: 'Please wait a minute before asking for another code.' };
    console.error('resend failed:', error.code, error.message);
    return { error: "We couldn't send a new code. Try again in a minute." };
  }
  return { notice: 'New code sent. Check your inbox (and spam folder).' };
}

// ── Forgot / reset password ─────────────────────────────────────────────

export async function forgotPassword(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = emailSchema.safeParse(formData.get('email') ?? '');
  if (!email.success)
    return { fieldErrors: { email: email.error.issues[0].message } };

  // Over the limit: say the same thing and send nothing (no enumeration,
  // no mail-bombing someone's inbox).
  if (await consumeRateLimit('forgot', email.data)) {
    const { error } = await (
      await createClient()
    ).auth.resetPasswordForEmail(email.data);
    if (error)
      console.error('resetPasswordForEmail failed:', error.code, error.message);
  }
  await setPendingEmail(email.data);
  redirect('/reset-password?sent=1');
}

export async function resetPassword(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = resetSchema.safeParse(formObject(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { email, code, password } = parsed.data;

  const weak = await passwordProblem(password, [email.split('@')[0]]);
  if (weak) return { fieldErrors: { password: weak } };

  if (!(await consumeRateLimit('verify', email))) return { error: TOO_MANY };

  const supabase = await createClient();
  const { error: otpError } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: 'recovery',
  });
  if (otpError) return { fieldErrors: { code: BAD_CODE } };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === 'same_password') {
      return {
        fieldErrors: {
          password: 'That is your current password. Pick a new one.',
        },
      };
    }
    console.error('updateUser(password) failed:', error.code, error.message);
    return {
      error:
        "Your code worked, but we couldn't save the new password. Try again.",
    };
  }

  await clearPendingEmail();
  redirect(await destinationAfterSignIn(supabase));
}

// ── Sign out ────────────────────────────────────────────────────────────

export async function signOut(scope: 'local' | 'global' = 'local') {
  await (await createClient()).auth.signOut({ scope });
  redirect('/login');
}
