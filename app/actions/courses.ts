'use server';

/**
 * Joining a class (docs 06, 11). Runs as the signed-in user through
 * join_course_by_code, which holds the real rules (rate-limited, published,
 * code enabled).
 */

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { joinCodeSchema } from '@/lib/auth/schemas';
import { JOIN_NONE, joinError } from '@/lib/courses/join';

export type JoinResult = { error?: string };

export async function joinCourseByCode(rawCode: string): Promise<JoinResult> {
  const code = joinCodeSchema.safeParse(rawCode);
  if (!code.success) return { error: code.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=%2Fclasses');
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) redirect('/onboarding');

  const { data, error } = await supabase.rpc('join_course_by_code', {
    p_code: code.data,
  });
  if (error) return { error: joinError(error) };
  const course = data?.[0];
  if (!course) return { error: JOIN_NONE };
  redirect(`/c/${course.id}?joined=1`);
}
