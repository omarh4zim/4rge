import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { extractText, getDocumentProxy } from 'unpdf';
import { generateJson } from '@/lib/ai';
import { fixCodePrompt, outlinePrompt, topicPrompt } from '@/lib/ai/prompts';
import {
  FixCodeSchema,
  OutlineSchema,
  TopicDraftSchema,
  type ExerciseDraft,
  type TopicDraft,
} from '@/lib/ai/schemas';
import { callCompileService } from '@/lib/code/compile-client';
import { composeCheck } from '@/lib/code/compose';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Database, Json } from '@/lib/supabase/types';

type JsonValue = NonNullable<Json>;
import { loadClassContext } from './context';

/**
 * Lecture import (docs/00-vision.md §6), one step per request so each stays
 * well inside a serverless time limit. Every step runs with the teacher's own
 * client: RLS is what proves they own the lecture. Only exercise secrets go
 * through the service role.
 *
 *   extract   PDF → lecture_slides (+ text of attached PDFs)
 *   outline   slides → topics (pending)
 *   generate  one topic → Understand, examples (slide-checked), exercises
 */

type Client = SupabaseClient<Database>;

export class ImportError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
  }
}

export const MATERIALS_BUCKET = 'course-materials';
const MAX_SLIDES = 120;

export async function pdfPages(bytes: Uint8Array): Promise<string[]> {
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: false });
  return (text as string[]).map((t) => t.replace(/\u0000/g, '').trim());
}

async function download(supabase: Client, path: string): Promise<Uint8Array> {
  const { data, error } = await supabase.storage
    .from(MATERIALS_BUCKET)
    .download(path);
  if (error || !data) throw new ImportError("Couldn't read the uploaded file.");
  return new Uint8Array(await data.arrayBuffer());
}

export async function setLecture(
  supabase: Client,
  id: string,
  patch: Database['public']['Tables']['lectures']['Update']
) {
  const { error } = await supabase.from('lectures').update(patch).eq('id', id);
  if (error) throw new ImportError(error.message, 500);
}

/**
 * Once no topic is pending or generating, the import is over: ready to
 * review (failed topics show in the editor with Regenerate), or failed when
 * not one topic could be written.
 */
export async function settleLecture(
  supabase: Client,
  lectureId: string,
  lastError: string | null
) {
  const { data } = await supabase
    .from('topics')
    .select('gen_status')
    .eq('lecture_id', lectureId);
  const states = (data ?? []).map((t) => t.gen_status);
  if (states.some((g) => g === 'pending' || g === 'generating')) return;
  await setLecture(
    supabase,
    lectureId,
    states.length && states.every((g) => g === 'failed')
      ? {
          import_status: 'failed',
          import_error: lastError ?? 'No topic could be written.',
        }
      : { import_status: 'ready', import_error: null }
  );
}

async function loadLecture(supabase: Client, id: string) {
  const [{ data }, { data: auth }] = await Promise.all([
    supabase
      .from('lectures')
      .select(
        'id, course_id, position, label, title, summary, source_path, import_status, courses(owner_id)'
      )
      .eq('id', id)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);
  // A student (or another teacher) enrolled in the class can read a published
  // lecture; only its owner may run imports (and spend AI tokens) on it.
  if (!data || !auth.user || data.courses?.owner_id !== auth.user.id)
    throw new ImportError('Lecture not found.', 404);
  return data;
}

// ---------------------------------------------------------------------------

export async function extractLecture(supabase: Client, lectureId: string) {
  const lecture = await loadLecture(supabase, lectureId);
  if (!lecture.source_path)
    throw new ImportError('Upload the lecture PDF first.');
  await setLecture(supabase, lectureId, {
    import_status: 'extracting',
    import_error: null,
  });
  try {
    const pages = (
      await pdfPages(await download(supabase, lecture.source_path))
    ).slice(0, MAX_SLIDES);
    if (pages.every((p) => p.length === 0))
      throw new ImportError(
        'This PDF has no selectable text (it may be scanned images). Export the slides from PowerPoint as PDF and upload that.'
      );
    await supabase.from('lecture_slides').delete().eq('lecture_id', lectureId);
    const { error } = await supabase.from('lecture_slides').insert(
      pages.map((text, i) => ({
        lecture_id: lectureId,
        number: i + 1,
        text: text.slice(0, 20_000),
      }))
    );
    if (error) throw new ImportError(error.message, 500);

    // Attached PDFs (exercise sheets, solutions) get their text too.
    const { data: files } = await supabase
      .from('lecture_files')
      .select('id, storage_path, text_content')
      .eq('lecture_id', lectureId);
    for (const f of files ?? []) {
      if (!f.storage_path || f.text_content) continue;
      const text = (
        await pdfPages(await download(supabase, f.storage_path))
      ).join('\n\n');
      await supabase
        .from('lecture_files')
        .update({ text_content: text.slice(0, 100_000) })
        .eq('id', f.id);
    }
    await setLecture(supabase, lectureId, {
      import_status: 'outlining',
      slide_count: pages.length,
    });
    return { slides: pages.length };
  } catch (e) {
    await fail(supabase, lectureId, e);
    throw e;
  }
}

async function fail(supabase: Client, lectureId: string, e: unknown) {
  const message =
    e instanceof Error ? e.message.slice(0, 500) : 'Import failed.';
  await supabase
    .from('lectures')
    .update({ import_status: 'failed', import_error: message })
    .eq('id', lectureId);
}

async function slidesOf(supabase: Client, lectureId: string) {
  const { data } = await supabase
    .from('lecture_slides')
    .select('number, text')
    .eq('lecture_id', lectureId)
    .order('number');
  return data ?? [];
}

// ---------------------------------------------------------------------------

export async function outlineLecture(
  supabase: Client,
  lectureId: string,
  fileName: string
) {
  const lecture = await loadLecture(supabase, lectureId);
  try {
    const slides = await slidesOf(supabase, lectureId);
    if (slides.length === 0) throw new ImportError('Extract the slides first.');
    const { data: previous } = await supabase
      .from('lectures')
      .select('label, title, position')
      .eq('course_id', lecture.course_id)
      .lt('position', lecture.position)
      .order('position');
    const prompt = outlinePrompt({
      fileName,
      slides,
      previousLabels: (previous ?? []).map((l) =>
        `${l.label ?? ''} ${l.title}`.trim()
      ),
    });
    const outline = await generateJson({
      task: 'outline',
      schema: OutlineSchema,
      ...prompt,
      maxOutputTokens: 4096,
    });

    const last = slides.at(-1)!.number;
    const topics = outline.topics.map((t, i) => ({
      lecture_id: lectureId,
      course_id: lecture.course_id,
      position: i + 1,
      title: t.title,
      summary: t.summary,
      slide_from: Math.min(Math.max(1, t.slide_from), last),
      slide_to: Math.min(Math.max(t.slide_from, t.slide_to), last),
      gen_status: 'pending' as const,
    }));
    await supabase.from('topics').delete().eq('lecture_id', lectureId);
    const { error } = await supabase.from('topics').insert(topics);
    if (error) throw new ImportError(error.message, 500);
    await setLecture(supabase, lectureId, {
      label: lecture.label || outline.label || null,
      // A title the teacher typed wins over the AI's.
      title:
        lecture.title && lecture.title !== fileName
          ? lecture.title
          : outline.title,
      summary: outline.summary,
      import_status: 'generating',
    });
    const { data: rows } = await supabase
      .from('topics')
      .select('id, title')
      .eq('lecture_id', lectureId)
      .order('position');
    return { topics: rows ?? [] };
  } catch (e) {
    await fail(supabase, lectureId, e);
    throw e;
  }
}

// ---------------------------------------------------------------------------

/** DartPad flags `import 'dart:io'` itself; our stdin shim makes it work. */
function realErrors(
  issues: { kind: string; message: string; location?: { line: number } }[]
) {
  return issues.filter(
    (i) => i.kind === 'error' && !/'dart:io' is not supported/.test(i.message)
  );
}

export async function analyzeErrors(source: string): Promise<string[] | null> {
  const out = await callCompileService('analyze', { source });
  if (!out.ok) return null; // compiler unreachable: unknown, not "broken"
  const issues =
    (
      out.data as {
        issues?: {
          kind: string;
          message: string;
          location?: { line: number };
        }[];
      }
    ).issues ?? [];
  return realErrors(issues).map(
    (i) => `line ${i.location?.line ?? '?'}: ${i.message}`
  );
}

type ExampleRow = Database['public']['Tables']['examples']['Insert'];

/**
 * Slide check: compile the example; when it fails, keep the teacher's code
 * as original_code and (for AI drafts) offer a minimal fix for review.
 */
async function slideCheck(
  example: ExampleRow,
  aiFix: boolean
): Promise<ExampleRow> {
  const errors = await analyzeErrors(example.code);
  if (errors === null) return { ...example, compile_ok: null };
  if (errors.length === 0) return { ...example, compile_ok: true };
  if (!aiFix)
    return {
      ...example,
      compile_ok: false,
      compile_error: errors.slice(0, 5).join('\n').slice(0, 2000),
    };
  const fix = await generateJson({
    task: 'fix',
    schema: FixCodeSchema,
    ...fixCodePrompt({ code: example.code, errors: errors.join('\n') }),
    maxOutputTokens: 8192,
  }).catch(() => null);
  const fixedOk =
    fix && fix.code !== example.code
      ? (await analyzeErrors(fix.code))?.length === 0
      : false;
  // The walkthrough's line numbers were written for the original code; a
  // minimal fix keeps them close enough to still read correctly.
  return {
    ...example,
    compile_ok: false,
    compile_error: [
      ...errors.slice(0, 5),
      fixedOk && fix
        ? `Suggested fix: ${fix.change}`
        : 'No automatic fix found.',
    ]
      .join('\n')
      .slice(0, 2000),
    original_code: example.code,
    code: fixedOk && fix ? fix.code : example.code,
  };
}

/** Do the solution and its checks compile together? (Running them happens in the browser.) */
async function exerciseCompiles(x: ExerciseDraft): Promise<boolean | null> {
  if (x.kind === 'predict' || x.kind === 'explain') {
    if (x.kind === 'explain') return true;
    const errs = await analyzeErrors(x.starter_code);
    return errs === null ? null : errs.length === 0;
  }
  if (!x.check_code.trim()) return false;
  const composed = composeCheck({
    source: x.solution,
    runtime: x.runtime,
    checkCode: x.check_code,
    nonce: 'analyze0',
    stdin: x.stdin || null,
  });
  const errs = await analyzeErrors(composed.source);
  return errs === null ? null : errs.length === 0;
}

/**
 * Stores one topic's draft: examples (compile-checked), exercises, their
 * secrets (service role only) and the Understand content. Used by the AI
 * generator and by lecture packs (lib/teach/pack.ts), so both get the same
 * checks. Replaces whatever the topic had (regenerate is the same call).
 */
export async function saveTopicDraft(
  supabase: Client,
  topic: { id: string; course_id: string; summary: string | null },
  draft: TopicDraft,
  opts: { aiFix: boolean }
) {
  const examples = await Promise.all(
    draft.examples.map((e, i) =>
      slideCheck(
        {
          topic_id: topic.id,
          course_id: topic.course_id,
          position: i + 1,
          title: e.title,
          code: e.code,
          runtime: e.runtime,
          origin: e.origin,
          slides: e.slides,
          stdin: e.stdin,
          walkthrough: e.walkthrough as unknown as JsonValue,
          predict: (e.predict ?? null) as Json,
        },
        opts.aiFix
      )
    )
  );
  const compiles = await Promise.all(draft.exercises.map(exerciseCompiles));

  await supabase.from('examples').delete().eq('topic_id', topic.id);
  await supabase.from('exercises').delete().eq('topic_id', topic.id);
  if (examples.length) {
    const { error } = await supabase.from('examples').insert(examples);
    if (error) throw new ImportError(error.message, 500);
  }
  if (draft.exercises.length) {
    const { data: inserted, error } = await supabase
      .from('exercises')
      .insert(
        draft.exercises.map((x, i) => ({
          topic_id: topic.id,
          course_id: topic.course_id,
          position: i + 1,
          kind: x.kind,
          title: x.title,
          prompt: x.prompt,
          starter_code: x.starter_code,
          runtime: x.runtime,
          difficulty: x.difficulty,
          origin: x.from_teacher ? 'teacher' : 'ai',
          stdin: x.stdin,
          verified: false,
        }))
      )
      .select('id, position');
    if (error) throw new ImportError(error.message, 500);
    const byPos = new Map((inserted ?? []).map((r) => [r.position, r.id]));
    const { error: se } = await createAdminClient()
      .from('exercise_secrets')
      .insert(
        draft.exercises.map((x, i) => ({
          exercise_id: byPos.get(i + 1)!,
          solution: x.solution,
          check_code: x.check_code,
          expected_output: x.kind === 'predict' ? x.solution : null,
          hints: x.hints as unknown as JsonValue,
        }))
      );
    if (se) throw new ImportError(se.message, 500);
  }

  const problems = [
    ...examples
      .filter((e) => e.compile_ok === false)
      .map((e) => `Example "${e.title}" didn't compile.`),
    ...draft.exercises
      .filter((_, i) => compiles[i] === false)
      .map(
        (x) =>
          `Exercise "${x.title}" needs review: its solution and checks don't compile together.`
      ),
  ];
  await supabase
    .from('topics')
    .update({
      summary: draft.summary || topic.summary,
      content: {
        sections: draft.sections,
        checks: draft.checks,
        words: draft.words ?? [],
        // Example i (position i + 1) is shown after this section; null = after the lesson text.
        example_sections: draft.examples.map((e) => e.section ?? null),
      } as unknown as JsonValue,
      bridges: draft.bridges as unknown as JsonValue,
      gen_status: 'ready',
      gen_error: problems.length ? problems.join('\n').slice(0, 2000) : null,
    })
    .eq('id', topic.id);

  return {
    examples: examples.length,
    exercises: draft.exercises.length,
    problems,
  };
}

export async function generateTopic(supabase: Client, topicId: string) {
  const { data: topic } = await supabase
    .from('topics')
    .select('id, lecture_id, course_id, title, summary, slide_from, slide_to')
    .eq('id', topicId)
    .maybeSingle();
  if (!topic) throw new ImportError('Topic not found.', 404);
  const lecture = await loadLecture(supabase, topic.lecture_id);

  await supabase
    .from('topics')
    .update({ gen_status: 'generating', gen_error: null })
    .eq('id', topicId);
  if (lecture.import_status !== 'generating')
    await setLecture(supabase, lecture.id, {
      import_status: 'generating',
      import_error: null,
    });
  try {
    const allSlides = await slidesOf(supabase, lecture.id);
    const from = Math.max(1, (topic.slide_from ?? 1) - 1);
    const to = (topic.slide_to ?? allSlides.length) + 1;
    const slides = allSlides.filter((s) => s.number >= from && s.number <= to);
    const { data: files } = await supabase
      .from('lecture_files')
      .select('name, kind, text_content')
      .eq('lecture_id', lecture.id);
    const ctx = await loadClassContext(
      supabase,
      lecture.course_id,
      lecture.position
    );
    const label = lecture.label ?? `Lecture ${lecture.position}`;

    const draft = await generateJson({
      task: 'topic',
      schema: TopicDraftSchema,
      ...topicPrompt({
        ctx,
        lectureLabel: label,
        topicTitle: topic.title,
        topicSummary: topic.summary ?? '',
        slides,
        classFiles: (files ?? []).map((f) => ({
          name: f.name,
          kind: f.kind,
          text: f.text_content,
        })),
      }),
      maxOutputTokens: 32_768,
    });

    const saved = await saveTopicDraft(
      supabase,
      { id: topicId, course_id: topic.course_id, summary: topic.summary },
      draft,
      { aiFix: true }
    );
    await settleLecture(supabase, lecture.id, null);
    return saved;
  } catch (e) {
    const message =
      e instanceof Error ? e.message.slice(0, 500) : 'Generation failed.';
    await supabase
      .from('topics')
      .update({ gen_status: 'failed', gen_error: message })
      .eq('id', topicId);
    await settleLecture(supabase, lecture.id, message).catch(() => {});
    throw e;
  }
}
