'use server';

/**
 * Joining and enrolling (docs 06, 11). Both run as the signed-in user through
 * the RPCs, which hold the real rules: join_course_by_code (rate-limited,
 * private + published + code enabled) and enroll_public (public + published).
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
  if (!user) redirect('/login?next=%2Fcourses');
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
  redirect(`/courses/${encodeURIComponent(course.slug)}?joined=1`);
}

export async function enrollInCourse(courseId: string): Promise<JoinResult> {
  const id = z.uuid().safeParse(courseId);
  if (!id.success) return { error: "We couldn't find that course." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/signup');
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) redirect('/onboarding');

  const { error } = await supabase.rpc('enroll_public', {
    p_course_id: id.data,
  });
  if (error) {
    console.error('enroll_public failed:', error.code, error.message);
    return {
      error: "We couldn't enroll you right now. Try again in a moment.",
    };
  }
  const { data: course } = await supabase
    .from('courses')
    .select('slug')
    .eq('id', id.data)
    .maybeSingle();
  // enroll_public silently does nothing for a removed student; the course
  // page shows the real state either way.
  redirect(
    course ? `/courses/${encodeURIComponent(course.slug)}` : '/dashboard'
  );
}
