'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import {
  joinCodeSchema,
  usernameSchema,
  type FormState,
} from '@/lib/auth/schemas';

const firstMoveSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('join'), code: joinCodeSchema }),
  z.object({ kind: z.literal('enroll'), courseId: z.uuid() }),
]);

const onboardingSchema = z.object({
  accountType: z.enum(['student', 'teacher', 'self_learner']),
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .max(60, 'Keep it under 60 characters.')
    .optional()
    .default(''),
  avatarUrl: z.string().trim().max(500).optional().default(''),
  institution: z
    .string()
    .trim()
    .max(120, 'Keep it under 120 characters.')
    .optional()
    .default(''),
  firstMove: firstMoveSchema,
  /** Teachers: "Explore first" lands on the dashboard instead of /teach. */
  exploreFirst: z.boolean().optional().default(false),
});

export type OnboardingInput = z.input<typeof onboardingSchema>;

/** Plain-language message for a join_course_by_code / enroll_public failure. */
function joinError(error: { code?: string; message: string }): string {
  if (error.code === 'RL429')
    return 'Too many wrong codes. Wait an hour, or ask your teacher to check the code.';
  if (error.code === '42501' && /removed/.test(error.message)) {
    return 'Your teacher removed you from this class. Ask them to add you back.';
  }
  return "We couldn't add you to that course. Try again in a moment.";
}

/**
 * Finishes onboarding (doc 11): writes the profile, runs the optional first
 * move (join by code / enroll in a public course) with the user's own
 * session, then sets onboarded_at last, so a failed join doesn't strand
 * anyone half-onboarded.
 */
export async function completeOnboarding(
  input: OnboardingInput
): Promise<FormState> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field =
      issue.path[0] === 'firstMove' ? 'joinCode' : String(issue.path[0]);
    return { fieldErrors: { [field]: issue.message } };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (!user.email_confirmed_at) redirect('/verify');

  // Avatars: only the OAuth photo or one this user uploaded to their own
  // folder in the avatars bucket; anything else is dropped.
  const ownFolder = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.id}/`;
  const oauthAvatar =
    (user.user_metadata?.avatar_url as string | undefined) ?? '';
  const avatarUrl =
    v.avatarUrl &&
    (v.avatarUrl === oauthAvatar || v.avatarUrl.startsWith(ownFolder))
      ? v.avatarUrl
      : null;

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      account_type: v.accountType,
      username: v.username,
      display_name: v.displayName || null,
      avatar_url: avatarUrl,
      institution: v.accountType === 'teacher' ? v.institution || null : null,
    })
    .eq('id', user.id);
  if (profileError) {
    if (profileError.code === '23505')
      return {
        fieldErrors: { username: 'That username was just taken. Try another.' },
      };
    if (profileError.code === '23514')
      return {
        fieldErrors: { username: "That username isn't allowed. Try another." },
      };
    if (profileError.code === '42501' && /30 days/.test(profileError.message)) {
      return {
        fieldErrors: {
          username:
            'You changed your username recently. Keep your current one for now.',
        },
      };
    }
    console.error(
      'onboarding profile update failed:',
      profileError.code,
      profileError.message
    );
    return { error: "We couldn't save your profile. Try again in a moment." };
  }

  if (v.firstMove.kind === 'join') {
    const { data, error } = await supabase.rpc('join_course_by_code', {
      p_code: v.firstMove.code,
    });
    if (error) return { fieldErrors: { joinCode: joinError(error) } };
    if (!data?.length)
      return {
        fieldErrors: {
          joinCode:
            "That code doesn't match an open class. Check it with your teacher.",
        },
      };
  } else if (v.firstMove.kind === 'enroll') {
    const { error } = await supabase.rpc('enroll_public', {
      p_course_id: v.firstMove.courseId,
    });
    if (error) return { error: joinError(error) };
  }

  const { error: doneError } = await supabase
    .from('profiles')
    .update({ onboarded_at: new Date().toISOString() })
    .eq('id', user.id)
    .is('onboarded_at', null);
  if (doneError) {
    console.error(
      'onboarding finish failed:',
      doneError.code,
      doneError.message
    );
    return {
      error:
        "We couldn't finish setting up your account. Try again in a moment.",
    };
  }

  // A picked course would open its first lesson, but that route arrives in
  // R3; until then the dashboard lists the new course.
  redirect(
    v.accountType === 'teacher' && !v.exploreFirst ? '/teach' : '/dashboard'
  );
}
