import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { TopicDraftSchema } from '@/lib/ai/schemas';
import type { Database } from '@/lib/supabase/types';
import { ImportError, saveTopicDraft, settleLecture } from './import';

/**
 * A lecture pack: a whole lecture prepared outside the app (by the teacher or
 * a helper) as JSON: slide text, class files and finished topic drafts in the
 * same shape the AI generator produces. Importing one skips the AI entirely
 * and goes through the same save path (examples compile-checked, secrets via
 * the service role), landing as a draft lecture for review, verify, publish.
 */

export const PACK_FORMAT = '4rge-lecture-pack@1';

export const LecturePackSchema = z.object({
  format: z.literal(PACK_FORMAT),
  position: z.number().int().min(0).max(999),
  label: z.string().max(40),
  title: z.string().min(1).max(200),
  summary: z.string().max(600),
  slides: z
    .array(
      z.object({
        number: z.number().int().min(1),
        text: z.string().max(20_000),
      })
    )
    .max(120),
  files: z
    .array(
      z.object({
        name: z.string().min(1).max(200),
        kind: z.enum(['code', 'exercise', 'solution', 'other']),
        text: z.string().max(100_000),
      })
    )
    .max(20)
    .default([]),
  topics: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        summary: z.string().max(400),
        slide_from: z.number().int().min(1).nullable(),
        slide_to: z.number().int().min(1).nullable(),
        draft: TopicDraftSchema,
      })
    )
    .min(1)
    .max(14),
});
export type LecturePack = z.infer<typeof LecturePackSchema>;

/** First few problems, readable: "topics.2.draft.exercises.0.title: Required". */
export function packProblems(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((i) => `${i.path.join('.') || 'pack'}: ${i.message}`)
    .join('\n');
}

type Client = SupabaseClient<Database>;

/**
 * Creates the lecture with its slides, files and topics, then saves every
 * topic draft. Runs with the teacher's client (RLS proves ownership); the
 * caller has already checked that the class is theirs.
 */
export async function importLecturePack(
  supabase: Client,
  courseId: string,
  pack: LecturePack
) {
  const { data: lecture, error } = await supabase
    .from('lectures')
    .insert({
      course_id: courseId,
      position: pack.position,
      label: pack.label || null,
      title: pack.title,
      summary: pack.summary,
      import_status: 'generating',
      slide_count: pack.slides.length || null,
    })
    .select('id')
    .single();
  if (error || !lecture)
    throw new ImportError(error?.message ?? 'Lecture not created.', 500);
  const lectureId = lecture.id;

  if (pack.slides.length) {
    const { error: se } = await supabase.from('lecture_slides').insert(
      pack.slides.map((s) => ({
        lecture_id: lectureId,
        number: s.number,
        text: s.text,
      }))
    );
    if (se) throw new ImportError(se.message, 500);
  }
  if (pack.files.length) {
    const { error: fe } = await supabase.from('lecture_files').insert(
      pack.files.map((f) => ({
        lecture_id: lectureId,
        course_id: courseId,
        name: f.name,
        kind: f.kind,
        text_content: f.text,
      }))
    );
    if (fe) throw new ImportError(fe.message, 500);
  }

  const { data: topics, error: te } = await supabase
    .from('topics')
    .insert(
      pack.topics.map((t, i) => ({
        lecture_id: lectureId,
        course_id: courseId,
        position: i + 1,
        title: t.title,
        summary: t.summary,
        slide_from: t.slide_from,
        slide_to: t.slide_to,
        gen_status: 'generating' as const,
      }))
    )
    .select('id, position, summary')
    .order('position');
  if (te || !topics)
    throw new ImportError(te?.message ?? 'Topics not created.', 500);

  const problems: string[] = [];
  let lastError: string | null = null;
  // One topic at a time: each compiles its examples on the shared compiler.
  for (const row of topics) {
    const t = pack.topics[row.position - 1];
    try {
      const saved = await saveTopicDraft(
        supabase,
        { id: row.id, course_id: courseId, summary: row.summary },
        t.draft,
        { aiFix: false }
      );
      problems.push(...saved.problems.map((p) => `${t.title}: ${p}`));
    } catch (e) {
      lastError = e instanceof Error ? e.message.slice(0, 500) : 'Save failed.';
      problems.push(`${t.title}: ${lastError}`);
      await supabase
        .from('topics')
        .update({ gen_status: 'failed', gen_error: lastError })
        .eq('id', row.id);
    }
  }
  await settleLecture(supabase, lectureId, lastError);
  return { lectureId, topics: topics.length, problems };
}
