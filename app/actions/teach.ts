'use server';

/**
 * Teacher actions (docs/00-vision.md §6). Every write goes through the
 * teacher's own Supabase client, so RLS (owner of the class) is the real
 * check; exercise secrets use the service role only after an explicit
 * ownership check here.
 */

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Database, Json } from '@/lib/supabase/types';

type Tables = Database['public']['Tables'];

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string };

const uuid = z.uuid();

async function teacher() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/teach');
  const { data: profile } = await supabase
    .from('profiles')
    .select('account_type, onboarded_at')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile?.onboarded_at) redirect('/onboarding');
  if (profile.account_type !== 'teacher') redirect('/classes');
  return { supabase, user };
}

function fail(
  error: { message?: string } | null | undefined,
  fallback: string
) {
  if (error?.message) console.error('teach action:', error.message);
  return { ok: false as const, error: fallback };
}

/** True when the signed-in teacher owns the class (RLS also enforces it). */
async function ownsClass(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  classId: string
) {
  const { data } = await supabase
    .from('courses')
    .select('owner_id')
    .eq('id', classId)
    .maybeSingle();
  return data?.owner_id === userId;
}

// ── Classes ───────────────────────────────────────────────────────────────────

const classSchema = z.object({
  title: z.string().trim().min(2, 'Give the class a name.').max(200),
  codeLabel: z.string().trim().max(40).optional().default(''),
  term: z.string().trim().max(60).optional().default(''),
});

export async function createClass(
  input: z.input<typeof classSchema>
): Promise<ActionResult> {
  const parsed = classSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const { supabase, user } = await teacher();
  const { data, error } = await supabase
    .from('courses')
    .insert({
      owner_id: user.id,
      title: parsed.data.title,
      code_label: parsed.data.codeLabel || null,
      term: parsed.data.term || null,
      status: 'published',
    })
    .select('id')
    .single();
  if (error || !data)
    return fail(error, "The class wasn't created. Try again.");
  redirect(`/teach/${data.id}/lectures?new=1`);
}

const settingsSchema = classSchema.extend({
  classId: uuid,
  tutorDailyLimit: z.number().int().min(0).max(200),
  anonymizeQuestions: z.boolean(),
  joinCodeEnabled: z.boolean(),
});

export async function updateClass(
  input: z.input<typeof settingsSchema>
): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const { supabase } = await teacher();
  const v = parsed.data;
  const { error } = await supabase
    .from('courses')
    .update({
      title: v.title,
      code_label: v.codeLabel || null,
      term: v.term || null,
      tutor_daily_limit: v.tutorDailyLimit,
      anonymize_questions: v.anonymizeQuestions,
      join_code_enabled: v.joinCodeEnabled,
    })
    .eq('id', v.classId);
  if (error) return fail(error, 'Settings were not saved. Try again.');
  revalidatePath(`/teach/${v.classId}`, 'layout');
  return { ok: true };
}

export async function rotateJoinCode(
  classId: string
): Promise<ActionResult<string>> {
  if (!uuid.safeParse(classId).success)
    return { ok: false, error: 'Invalid class.' };
  const { supabase } = await teacher();
  const { data, error } = await supabase.rpc('rotate_join_code', {
    p_course_id: classId,
  });
  if (error || !data) return fail(error, "The code wasn't changed. Try again.");
  revalidatePath(`/teach/${classId}`, 'layout');
  return { ok: true, data };
}

export async function archiveClass(
  classId: string,
  archived: boolean
): Promise<ActionResult> {
  if (!uuid.safeParse(classId).success)
    return { ok: false, error: 'Invalid class.' };
  const { supabase } = await teacher();
  const { error } = await supabase
    .from('courses')
    .update({ status: archived ? 'archived' : 'published' })
    .eq('id', classId);
  if (error) return fail(error, 'That did not work. Try again.');
  revalidatePath(`/teach/${classId}`, 'layout');
  return { ok: true };
}

export async function deleteClass(
  classId: string,
  confirmTitle: string
): Promise<ActionResult> {
  if (!uuid.safeParse(classId).success)
    return { ok: false, error: 'Invalid class.' };
  const { supabase, user } = await teacher();
  const { data: course } = await supabase
    .from('courses')
    .select('title, owner_id')
    .eq('id', classId)
    .maybeSingle();
  if (!course || course.owner_id !== user.id)
    return { ok: false, error: 'Class not found.' };
  if (confirmTitle.trim() !== course.title)
    return { ok: false, error: 'Type the class name exactly to confirm.' };
  // Uploaded files live outside the cascade.
  const admin = createAdminClient();
  const { data: lectures } = await supabase
    .from('lectures')
    .select('id')
    .eq('course_id', classId);
  for (const l of lectures ?? []) {
    const dir = `courses/${classId}/lectures/${l.id}`;
    const { data: files } = await admin.storage
      .from('course-materials')
      .list(dir);
    if (files?.length)
      await admin.storage
        .from('course-materials')
        .remove(files.map((f) => `${dir}/${f.name}`));
  }
  const { error } = await supabase.from('courses').delete().eq('id', classId);
  if (error) return fail(error, "The class wasn't deleted. Try again.");
  redirect('/teach');
}

export async function removeStudent(
  classId: string,
  userId: string
): Promise<ActionResult> {
  if (!uuid.safeParse(classId).success || !uuid.safeParse(userId).success)
    return { ok: false, error: 'Invalid request.' };
  const { supabase } = await teacher();
  const { error } = await supabase
    .from('enrollments')
    .update({ status: 'removed' })
    .eq('course_id', classId)
    .eq('user_id', userId);
  if (error) return fail(error, 'The student was not removed. Try again.');
  revalidatePath(`/teach/${classId}/students`);
  return { ok: true };
}

// ── Lectures ──────────────────────────────────────────────────────────────────

const newLectureSchema = z.object({
  classId: uuid,
  fileName: z.string().trim().min(1).max(200),
  title: z.string().trim().max(200).optional(),
});

/** Creates the lecture row; the browser then uploads the PDF to `uploadPath`. */
export async function createLecture(
  input: z.input<typeof newLectureSchema>
): Promise<ActionResult<{ lectureId: string; uploadPath: string }>> {
  const parsed = newLectureSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid lecture.' };
  const { supabase, user } = await teacher();
  const { classId, fileName } = parsed.data;
  if (!(await ownsClass(supabase, user.id, classId)))
    return { ok: false, error: 'Class not found.' };
  const { data: last } = await supabase
    .from('lectures')
    .select('position')
    .eq('course_id', classId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();
  // "6-Creating Interactive applications.pdf" → position 6 when it's free.
  const numbered = Number(/^(\d{1,2})\b/.exec(fileName)?.[1] ?? NaN);
  const position = Number.isFinite(numbered)
    ? numbered
    : (last?.position ?? 0) + 1;
  const title =
    parsed.data.title ||
    fileName
      .replace(/\.pdf$/i, '')
      .replace(/^\d+\s*[-_.]\s*/, '')
      .trim() ||
    'Lecture';
  const { data, error } = await supabase
    .from('lectures')
    .insert({ course_id: classId, position, title, import_status: 'uploaded' })
    .select('id')
    .single();
  if (error || !data)
    return fail(error, "The lecture wasn't created. Try again.");
  const uploadPath = `courses/${classId}/lectures/${data.id}/source.pdf`;
  await supabase
    .from('lectures')
    .update({ source_path: uploadPath })
    .eq('id', data.id);
  return { ok: true, data: { lectureId: data.id, uploadPath } };
}

const fileSchema = z.object({
  lectureId: uuid,
  name: z.string().trim().min(1).max(200),
  kind: z.enum(['code', 'exercise', 'solution', 'other']),
  text: z.string().max(100_000).optional(),
  storagePath: z.string().max(400).optional(),
});

/** Class code (text) or an exercise/solution PDF (already uploaded). */
export async function addLectureFile(
  input: z.input<typeof fileSchema>
): Promise<ActionResult> {
  const parsed = fileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid file.' };
  const { supabase } = await teacher();
  const v = parsed.data;
  const { data: lecture } = await supabase
    .from('lectures')
    .select('course_id')
    .eq('id', v.lectureId)
    .maybeSingle();
  if (!lecture) return { ok: false, error: 'Lecture not found.' };
  if (
    v.storagePath &&
    !v.storagePath.startsWith(
      `courses/${lecture.course_id}/lectures/${v.lectureId}/`
    )
  )
    return { ok: false, error: 'Invalid file path.' };
  const { error } = await supabase.from('lecture_files').insert({
    lecture_id: v.lectureId,
    course_id: lecture.course_id,
    name: v.name,
    kind: v.kind,
    text_content: v.text ?? '',
    storage_path: v.storagePath ?? null,
  });
  if (error) return fail(error, "The file wasn't added. Try again.");
  return { ok: true };
}

export async function updateLecture(input: {
  lectureId: string;
  title?: string;
  label?: string;
  position?: number;
}): Promise<ActionResult> {
  const parsed = z
    .object({
      lectureId: uuid,
      title: z.string().trim().min(1).max(200).optional(),
      label: z.string().trim().max(40).optional(),
      position: z.number().int().min(0).max(999).optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid lecture.' };
  const { supabase } = await teacher();
  const { lectureId, ...patch } = parsed.data;
  const { error } = await supabase
    .from('lectures')
    .update(patch)
    .eq('id', lectureId);
  if (error) return fail(error, 'Not saved. Try again.');
  return { ok: true };
}

/** Publishing a lecture publishes it and every finished topic in it. */
export async function publishLecture(
  lectureId: string,
  publish: boolean
): Promise<ActionResult> {
  if (!uuid.safeParse(lectureId).success)
    return { ok: false, error: 'Invalid lecture.' };
  const { supabase } = await teacher();
  const status = publish ? 'published' : 'draft';
  const { data: lecture, error } = await supabase
    .from('lectures')
    .update({ status })
    .eq('id', lectureId)
    .select('course_id')
    .maybeSingle();
  if (error || !lecture) return fail(error, 'That did not work. Try again.');
  if (publish) {
    await supabase
      .from('topics')
      .update({ status: 'published' })
      .eq('lecture_id', lectureId)
      .eq('gen_status', 'ready');
  }
  revalidatePath(`/teach/${lecture.course_id}`, 'layout');
  return { ok: true };
}

export async function deleteLecture(lectureId: string): Promise<ActionResult> {
  if (!uuid.safeParse(lectureId).success)
    return { ok: false, error: 'Invalid lecture.' };
  const { supabase } = await teacher();
  const { data: lecture } = await supabase
    .from('lectures')
    .select('course_id')
    .eq('id', lectureId)
    .maybeSingle();
  if (!lecture) return { ok: false, error: 'Lecture not found.' };
  const admin = createAdminClient();
  const dir = `courses/${lecture.course_id}/lectures/${lectureId}`;
  const { data: files } = await admin.storage
    .from('course-materials')
    .list(dir);
  if (files?.length)
    await admin.storage
      .from('course-materials')
      .remove(files.map((f) => `${dir}/${f.name}`));
  const { error } = await supabase
    .from('lectures')
    .delete()
    .eq('id', lectureId);
  if (error) return fail(error, "The lecture wasn't deleted. Try again.");
  revalidatePath(`/teach/${lecture.course_id}`, 'layout');
  return { ok: true };
}

// ── Topics, examples, exercises ──────────────────────────────────────────────

const sectionSchema = z.object({
  heading: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(4000),
  slides: z.array(z.number().int().min(1)).max(40),
});
const checkSchema = z.object({
  question: z.string().trim().min(1).max(300),
  choices: z.array(z.string().trim().min(1).max(200)).min(2).max(4),
  answer: z.number().int().min(0).max(3),
  why: z.string().trim().max(600),
  section: z.number().int().min(1).max(12).optional(),
});

export async function updateTopic(input: {
  topicId: string;
  title?: string;
  summary?: string;
  status?: 'draft' | 'published';
  sections?: z.input<typeof sectionSchema>[];
  checks?: z.input<typeof checkSchema>[];
}): Promise<ActionResult> {
  const parsed = z
    .object({
      topicId: uuid,
      title: z.string().trim().min(1).max(200).optional(),
      summary: z.string().trim().max(1000).optional(),
      status: z.enum(['draft', 'published']).optional(),
      sections: z.array(sectionSchema).max(12).optional(),
      checks: z
        .array(checkSchema.refine((c) => c.answer < c.choices.length))
        .max(6)
        .optional(),
    })
    .safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid topic.',
    };
  const { supabase } = await teacher();
  const { topicId, sections, checks, ...patch } = parsed.data;
  const update: Tables['topics']['Update'] = { ...patch };
  if (sections || checks) {
    const { data: current } = await supabase
      .from('topics')
      .select('content')
      .eq('id', topicId)
      .maybeSingle();
    const content = (current?.content ?? {}) as Record<string, unknown>;
    update.content = {
      ...content,
      ...(sections ? { sections } : {}),
      ...(checks ? { checks } : {}),
    } as NonNullable<Json>;
  }
  const { error } = await supabase
    .from('topics')
    .update(update)
    .eq('id', topicId);
  if (error) return fail(error, 'Not saved. Try again.');
  return { ok: true };
}

export async function addTopic(
  lectureId: string,
  title: string
): Promise<ActionResult<string>> {
  const parsed = z
    .object({ lectureId: uuid, title: z.string().trim().min(1).max(200) })
    .safeParse({ lectureId, title });
  if (!parsed.success) return { ok: false, error: 'Give the topic a title.' };
  const { supabase } = await teacher();
  const { data: lecture } = await supabase
    .from('lectures')
    .select('course_id')
    .eq('id', lectureId)
    .maybeSingle();
  if (!lecture) return { ok: false, error: 'Lecture not found.' };
  const { count } = await supabase
    .from('topics')
    .select('id', { count: 'exact', head: true })
    .eq('lecture_id', lectureId);
  const { data, error } = await supabase
    .from('topics')
    .insert({
      lecture_id: lectureId,
      course_id: lecture.course_id,
      title: parsed.data.title,
      position: (count ?? 0) + 1,
      gen_status: 'pending',
    })
    .select('id')
    .single();
  if (error || !data) return fail(error, "The topic wasn't added. Try again.");
  return { ok: true, data: data.id };
}

export async function reorderTopics(
  lectureId: string,
  ids: string[]
): Promise<ActionResult> {
  if (
    !uuid.safeParse(lectureId).success ||
    !z.array(uuid).max(40).safeParse(ids).success
  )
    return { ok: false, error: 'Invalid order.' };
  const { supabase } = await teacher();
  for (const [i, id] of ids.entries()) {
    const { error } = await supabase
      .from('topics')
      .update({ position: i + 1 })
      .eq('id', id)
      .eq('lecture_id', lectureId);
    if (error) return fail(error, 'The new order was not saved. Try again.');
  }
  return { ok: true };
}

export async function deleteTopic(topicId: string): Promise<ActionResult> {
  if (!uuid.safeParse(topicId).success)
    return { ok: false, error: 'Invalid topic.' };
  const { supabase } = await teacher();
  const { error } = await supabase.from('topics').delete().eq('id', topicId);
  if (error) return fail(error, "The topic wasn't deleted. Try again.");
  return { ok: true };
}

export async function updateExample(input: {
  exampleId: string;
  title?: string;
  code?: string;
  stdin?: string;
  acceptFix?: boolean;
}): Promise<ActionResult> {
  const parsed = z
    .object({
      exampleId: uuid,
      title: z.string().trim().min(1).max(200).optional(),
      code: z.string().min(1).max(100_000).optional(),
      stdin: z.string().max(2000).optional(),
      acceptFix: z.boolean().optional(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid example.' };
  const { supabase } = await teacher();
  const { exampleId, acceptFix, ...patch } = parsed.data;
  const update: Tables['examples']['Update'] = { ...patch };
  // Accepting the fix keeps the corrected code and clears the warning.
  if (acceptFix)
    Object.assign(update, { compile_ok: true, compile_error: null });
  const { error } = await supabase
    .from('examples')
    .update(update)
    .eq('id', exampleId);
  if (error) return fail(error, 'Not saved. Try again.');
  return { ok: true };
}

export async function deleteExample(exampleId: string): Promise<ActionResult> {
  if (!uuid.safeParse(exampleId).success)
    return { ok: false, error: 'Invalid example.' };
  const { supabase } = await teacher();
  const { error } = await supabase
    .from('examples')
    .delete()
    .eq('id', exampleId);
  if (error) return fail(error, "The example wasn't deleted. Try again.");
  return { ok: true };
}

/** An exercise with its secrets, for the owner's review editor only. */
export async function loadExerciseForReview(exerciseId: string): Promise<
  ActionResult<{
    solution: string;
    checkCode: string;
    hints: string[];
    expectedOutput: string | null;
  }>
> {
  if (!uuid.safeParse(exerciseId).success)
    return { ok: false, error: 'Invalid exercise.' };
  const { supabase, user } = await teacher();
  const { data: x } = await supabase
    .from('exercises')
    .select('id, courses(owner_id)')
    .eq('id', exerciseId)
    .maybeSingle();
  if (!x || x.courses?.owner_id !== user.id)
    return { ok: false, error: 'Exercise not found.' };
  const { data: s } = await createAdminClient()
    .from('exercise_secrets')
    .select('solution, check_code, hints, expected_output')
    .eq('exercise_id', exerciseId)
    .maybeSingle();
  return {
    ok: true,
    data: {
      solution: s?.solution ?? '',
      checkCode: s?.check_code ?? '',
      hints: Array.isArray(s?.hints) ? (s.hints as unknown[]).map(String) : [],
      expectedOutput: s?.expected_output ?? null,
    },
  };
}

const exerciseSchema = z.object({
  exerciseId: uuid,
  title: z.string().trim().min(1).max(200),
  prompt: z.string().trim().min(1).max(20_000),
  starterCode: z.string().max(100_000),
  stdin: z.string().max(2000),
  difficulty: z.number().int().min(1).max(3),
  solution: z.string().max(100_000),
  checkCode: z.string().max(100_000),
  hints: z.array(z.string().trim().min(1).max(500)).max(3),
});

/** Saves an exercise; changing the solution or checks clears "verified". */
export async function saveExercise(
  input: z.input<typeof exerciseSchema>
): Promise<ActionResult> {
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid exercise.',
    };
  const { supabase, user } = await teacher();
  const v = parsed.data;
  const { data: x } = await supabase
    .from('exercises')
    .select('id, kind, courses(owner_id)')
    .eq('id', v.exerciseId)
    .maybeSingle();
  if (!x || x.courses?.owner_id !== user.id)
    return { ok: false, error: 'Exercise not found.' };
  const admin = createAdminClient();
  const { data: before } = await admin
    .from('exercise_secrets')
    .select('solution, check_code')
    .eq('exercise_id', v.exerciseId)
    .maybeSingle();
  const changed =
    before?.solution !== v.solution || before?.check_code !== v.checkCode;
  const { error } = await supabase
    .from('exercises')
    .update({
      title: v.title,
      prompt: v.prompt,
      starter_code: v.starterCode,
      stdin: v.stdin,
      difficulty: v.difficulty,
      ...(changed ? { verified: false } : {}),
    })
    .eq('id', v.exerciseId);
  if (error) return fail(error, 'Not saved. Try again.');
  const { error: se } = await admin.from('exercise_secrets').upsert({
    exercise_id: v.exerciseId,
    solution: v.solution,
    check_code: v.checkCode,
    hints: v.hints as unknown as NonNullable<Json>,
    expected_output: x.kind === 'predict' ? v.solution : null,
    updated_at: new Date().toISOString(),
  });
  if (se) return fail(se, 'The solution and checks were not saved. Try again.');
  return { ok: true };
}

/** Called by the review editor after the reference solution passed its checks in the browser. */
export async function markVerified(
  exerciseId: string,
  verified: boolean
): Promise<ActionResult> {
  if (!uuid.safeParse(exerciseId).success)
    return { ok: false, error: 'Invalid exercise.' };
  const { supabase } = await teacher();
  const { error } = await supabase
    .from('exercises')
    .update({ verified })
    .eq('id', exerciseId);
  if (error) return fail(error, 'Not saved.');
  return { ok: true };
}

export async function deleteExercise(
  exerciseId: string
): Promise<ActionResult> {
  if (!uuid.safeParse(exerciseId).success)
    return { ok: false, error: 'Invalid exercise.' };
  const { supabase } = await teacher();
  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('id', exerciseId);
  if (error) return fail(error, "The exercise wasn't deleted. Try again.");
  return { ok: true };
}

// ── Exams, flags ─────────────────────────────────────────────────────────────

const examSchema = z.object({
  classId: uuid,
  examId: uuid.optional(),
  title: z.string().trim().min(1, 'Name the exam.').max(120),
  examDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  lectureIds: z.array(uuid).min(1, 'Pick at least one lecture.').max(40),
  questionCount: z.number().int().min(3).max(40),
  publish: z.boolean(),
});

export async function saveExam(
  input: z.input<typeof examSchema>
): Promise<ActionResult> {
  const parsed = examSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const { supabase } = await teacher();
  const v = parsed.data;
  const row = {
    course_id: v.classId,
    title: v.title,
    exam_date: v.examDate,
    lecture_ids: v.lectureIds,
    question_count: v.questionCount,
    status: v.publish ? ('published' as const) : ('draft' as const),
  };
  const { error } = v.examId
    ? await supabase.from('exams').update(row).eq('id', v.examId)
    : await supabase.from('exams').insert(row);
  if (error) return fail(error, "The exam set wasn't saved. Try again.");
  revalidatePath(`/teach/${v.classId}/exams`);
  return { ok: true };
}

export async function deleteExam(
  examId: string,
  classId: string
): Promise<ActionResult> {
  if (!uuid.safeParse(examId).success)
    return { ok: false, error: 'Invalid exam.' };
  const { supabase } = await teacher();
  const { error } = await supabase.from('exams').delete().eq('id', examId);
  if (error) return fail(error, "The exam set wasn't deleted.");
  revalidatePath(`/teach/${classId}/exams`);
  return { ok: true };
}

/** Writes this week's class pulse with the AI (counts + questions, no names). */
export async function generatePulse(classId: string): Promise<ActionResult> {
  if (!uuid.safeParse(classId).success)
    return { ok: false, error: 'Invalid class.' };
  const { supabase, user } = await teacher();
  if (!(await ownsClass(supabase, user.id, classId)))
    return { ok: false, error: 'Class not found.' };
  const { aiEnabled, generateJson } = await import('@/lib/ai');
  if (!aiEnabled())
    return {
      ok: false,
      error: 'AI is not set up on this server yet (GEMINI_API_KEY).',
    };
  const { consumeRateLimit } = await import('@/lib/auth/rate-limit');
  if (!(await consumeRateLimit('aiTeacher', `user:${user.id}`)))
    return { ok: false, error: 'Too many AI requests this hour.' };
  const { pulseData, pulseForAi } = await import('@/lib/teach/pulse');
  const { pulsePrompt } = await import('@/lib/ai/prompts');
  const { PulseSchema } = await import('@/lib/ai/schemas');
  const { loadClassContext } = await import('@/lib/teach/context');
  const now = Date.now();
  const data = await pulseData(supabase, classId, now);
  try {
    const ctx = await loadClassContext(supabase, classId);
    const pulse = await generateJson({
      task: 'pulse',
      schema: PulseSchema,
      ...pulsePrompt({ ctx, data: pulseForAi(data) }),
      maxOutputTokens: 4096,
    });
    const { error } = await supabase.from('pulse_reports').insert({
      course_id: classId,
      period_start: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString(),
      period_end: new Date(now).toISOString(),
      content: pulse as unknown as NonNullable<Json>,
    });
    if (error)
      return fail(error, 'The pulse was written but not saved. Try again.');
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'The pulse could not be written.',
    };
  }
  revalidatePath(`/teach/${classId}`);
  return { ok: true };
}

export async function resolveFlag(
  flagId: string,
  classId: string
): Promise<ActionResult> {
  if (!uuid.safeParse(flagId).success)
    return { ok: false, error: 'Invalid flag.' };
  const { supabase } = await teacher();
  const { error } = await supabase
    .from('flags')
    .update({ status: 'resolved', resolved_at: new Date().toISOString() })
    .eq('id', flagId);
  if (error) return fail(error, 'Not saved.');
  revalidatePath(`/teach/${classId}`);
  return { ok: true };
}
