'use server';

/**
 * Completing lesson and quiz items (docs 04, 06). XP is awarded only here,
 * server-side, through complete_item → award_xp (idempotent). The item is
 * re-read with the user's own client first, so RLS confirms they can see it;
 * complete_item then checks membership, publication and release again.
 */

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { consumeRateLimit } from '@/lib/auth/rate-limit';
import {
  gradeQuiz,
  parseKey,
  parseQuiz,
  submissionSchema,
  type QuizResult,
} from '@/lib/items/quiz';

/** Doc 04 defaults when the teacher left an item's XP at 0. */
const DEFAULT_XP = { lesson: 2, quiz: 10 } as const;

export type CompleteResult = { xpAwarded?: number; error?: string };
export type QuizSubmitResult = CompleteResult & { result?: QuizResult };

const NOT_ENROLLED = 'Enroll in this course to save your progress and earn XP.';

async function visibleItem(itemId: string, kind: 'lesson' | 'quiz') {
  if (!z.uuid().safeParse(itemId).success) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  // Only onboarded accounts take part (doc 11 gate 3 also covers actions).
  const { data: profile } = await supabase
    .from('profiles')
    .select('onboarded_at')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) return null;
  const { data: item } = await supabase
    .from('course_items')
    .select('id, kind, xp, quiz, course_modules!inner(course_id)')
    .eq('id', itemId)
    .eq('kind', kind)
    .maybeSingle();
  if (!item) return null;
  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('status')
    .eq('user_id', user.id)
    .eq('course_id', item.course_modules.course_id)
    .maybeSingle();
  return { user, item, member: enrollment?.status === 'active' };
}

async function complete(
  userId: string,
  itemId: string,
  reason: 'lesson_read' | 'quiz_pass',
  xp: number
): Promise<CompleteResult> {
  const { data, error } = await createAdminClient().rpc('complete_item', {
    p_user_id: userId,
    p_item_id: itemId,
    p_reason: reason,
    p_xp: xp,
  });
  if (error) {
    if (error.code === '42501') return { error: NOT_ENROLLED };
    console.error('complete_item failed:', error.code, error.message);
    return { error: "We couldn't save your progress. Try again in a moment." };
  }
  return { xpAwarded: data ? xp : 0 };
}

export async function completeLesson(itemId: string): Promise<CompleteResult> {
  const found = await visibleItem(itemId, 'lesson');
  if (!found) return { error: "We couldn't find that lesson." };
  const xp = found.item.xp > 0 ? found.item.xp : DEFAULT_XP.lesson;
  return complete(found.user.id, itemId, 'lesson_read', xp);
}

export async function submitQuiz(
  itemId: string,
  answers: unknown
): Promise<QuizSubmitResult> {
  const found = await visibleItem(itemId, 'quiz');
  if (!found) return { error: "We couldn't find that quiz." };
  if (!found.member) return { error: NOT_ENROLLED };
  const submitted = submissionSchema.safeParse(answers);
  const quiz = parseQuiz(found.item.quiz);
  if (!submitted.success || !quiz)
    return {
      error: "That answer sheet didn't make sense. Reload and try again.",
    };

  if (!(await consumeRateLimit('quiz', `${found.user.id}:${itemId}`)))
    return {
      error:
        'Lots of tries in a row. Take a break and come back in a few minutes.',
    };

  const { data: secret } = await createAdminClient()
    .from('quiz_secrets')
    .select('answers')
    .eq('item_id', itemId)
    .maybeSingle();
  const key = parseKey(secret?.answers);
  if (!key) {
    console.error('quiz has no usable answer key:', itemId);
    return { error: "This quiz can't be graded yet. Let your teacher know." };
  }

  const graded = gradeQuiz(quiz, key, submitted.data);
  // On a fail, say only that it failed: per-question marks or even a score
  // let a few submissions map out the key (security review + verifier, R3).
  const result = graded.passed
    ? graded
    : { ...graded, correct: 0, results: {} };
  if (!result.passed) return { result, xpAwarded: 0 };
  const xp = found.item.xp > 0 ? found.item.xp : DEFAULT_XP.quiz;
  return {
    result,
    ...(await complete(found.user.id, itemId, 'quiz_pass', xp)),
  };
}
