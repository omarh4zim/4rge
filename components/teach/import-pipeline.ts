'use client';

import { addLectureFile, createLecture } from '@/app/actions/teach';
import { createClient } from '@/lib/supabase/client';

/**
 * Client-driven lecture import (docs/01-architecture.md §AI): each step is
 * its own request, so no single serverless call runs long, and a failed step
 * can be resumed. Uploads go straight from the browser to Storage (owner RLS).
 */

export type StepState = 'waiting' | 'running' | 'done' | 'failed';
export type ImportProgress = {
  upload: StepState;
  extract: StepState;
  outline: StepState;
  topics: { id: string; title: string; state: StepState }[];
  error: string | null;
  lectureId: string | null;
};

export type ClassFile = {
  file: File;
  kind: 'code' | 'exercise' | 'solution' | 'other';
};

async function post(url: string, body?: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!res.ok)
    throw new Error(
      (json?.message as string) ?? `Request failed (${res.status})`
    );
  return json ?? {};
}

const BUCKET = 'course-materials';

function safeName(name: string) {
  return name.replace(/[^\w.-]+/g, '_').slice(0, 120);
}

/** Generates pending topics, two at a time. */
async function generateTopics(
  topics: { id: string; title: string }[],
  update: (fn: (p: ImportProgress) => ImportProgress) => void
) {
  const queue = [...topics];
  const worker = async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
      const id = t.id;
      update((p) => ({
        ...p,
        topics: p.topics.map((x) =>
          x.id === id ? { ...x, state: 'running' } : x
        ),
      }));
      try {
        await post(`/api/teach/topics/${id}/generate`);
        update((p) => ({
          ...p,
          topics: p.topics.map((x) =>
            x.id === id ? { ...x, state: 'done' } : x
          ),
        }));
      } catch (e) {
        update((p) => ({
          ...p,
          error: (e as Error).message,
          topics: p.topics.map((x) =>
            x.id === id ? { ...x, state: 'failed' } : x
          ),
        }));
      }
    }
  };
  await Promise.all([worker(), worker()]);
}

export async function runImport(
  classId: string,
  pdf: File,
  files: ClassFile[],
  update: (fn: (p: ImportProgress) => ImportProgress) => void
) {
  const supabase = createClient();
  update((p) => ({ ...p, upload: 'running' }));
  const created = await createLecture({ classId, fileName: pdf.name });
  if (!created.ok) {
    update((p) => ({ ...p, upload: 'failed', error: created.error }));
    return;
  }
  const { lectureId, uploadPath } = created.data;
  update((p) => ({ ...p, lectureId }));
  const up = await supabase.storage
    .from(BUCKET)
    .upload(uploadPath, pdf, { contentType: 'application/pdf', upsert: true });
  if (up.error) {
    update((p) => ({
      ...p,
      upload: 'failed',
      error: "The PDF didn't upload. Check your connection and retry.",
    }));
    return;
  }
  for (const f of files) {
    if (/\.pdf$/i.test(f.file.name)) {
      const path = `courses/${classId}/lectures/${lectureId}/${safeName(f.file.name)}`;
      const r = await supabase.storage
        .from(BUCKET)
        .upload(path, f.file, { contentType: 'application/pdf', upsert: true });
      if (!r.error)
        await addLectureFile({
          lectureId,
          name: f.file.name,
          kind: f.kind,
          storagePath: path,
        });
    } else {
      const text = (await f.file.text()).slice(0, 100_000);
      await addLectureFile({
        lectureId,
        name: f.file.name,
        kind: f.kind,
        text,
      });
    }
  }
  update((p) => ({ ...p, upload: 'done' }));
  await continueImport(lectureId, pdf.name, update);
}

/** Runs whatever is left: extract → outline → generate pending/failed topics. */
export async function continueImport(
  lectureId: string,
  fileName: string,
  update: (fn: (p: ImportProgress) => ImportProgress) => void
) {
  const supabase = createClient();
  const { data: lecture } = await supabase
    .from('lectures')
    .select('import_status, slide_count')
    .eq('id', lectureId)
    .maybeSingle();
  if (!lecture) return;

  try {
    if (!lecture.slide_count) {
      update((p) => ({
        ...p,
        upload: 'done',
        extract: 'running',
        error: null,
      }));
      await post(`/api/teach/lectures/${lectureId}/extract`);
    }
    update((p) => ({ ...p, upload: 'done', extract: 'done' }));

    let { data: topics } = await supabase
      .from('topics')
      .select('id, title, gen_status')
      .eq('lecture_id', lectureId)
      .order('position');
    if (!topics?.length) {
      update((p) => ({ ...p, outline: 'running', error: null }));
      const out = (await post(`/api/teach/lectures/${lectureId}/outline`, {
        fileName,
      })) as {
        topics?: { id: string; title: string }[];
      };
      topics = (out.topics ?? []).map((t) => ({ ...t, gen_status: 'pending' }));
    }
    update((p) => ({
      ...p,
      outline: 'done',
      topics: (topics ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        state: t.gen_status === 'ready' ? 'done' : 'waiting',
      })),
    }));
    await generateTopics(
      (topics ?? []).filter((t) => t.gen_status !== 'ready'),
      update
    );
  } catch (e) {
    update((p) => ({
      ...p,
      error: (e as Error).message,
      extract: p.extract === 'running' ? 'failed' : p.extract,
      outline: p.outline === 'running' ? 'failed' : p.outline,
    }));
  }
}

export const emptyProgress = (): ImportProgress => ({
  upload: 'waiting',
  extract: 'waiting',
  outline: 'waiting',
  topics: [],
  error: null,
  lectureId: null,
});

/** "4-SolutionEx-List.txt" → { lecture: 4, kind: 'solution' }. */
export function guessFile(name: string): {
  number: number | null;
  kind: ClassFile['kind'];
} {
  const number = Number(/^(\d{1,2})\b/.exec(name)?.[1] ?? NaN);
  const lower = name.toLowerCase();
  const kind = /solution|solved/.test(lower)
    ? 'solution'
    : /exercise|lab|assignment|task/.test(lower)
      ? 'exercise'
      : /\.(dart|txt)$/.test(lower)
        ? 'code'
        : 'other';
  return { number: Number.isFinite(number) ? number : null, kind };
}
