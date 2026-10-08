import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ClassContext } from '@/lib/ai/prompts';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

/**
 * What the AI knows about a class: its name, teacher and the lectures taught
 * up to (and including) `uptoPosition`, with their topic titles. Read with
 * the caller's client, so a student only ever sees published content here.
 */
export async function loadClassContext(
  supabase: Client,
  courseId: string,
  uptoPosition?: number
): Promise<ClassContext> {
  const [{ data: course }, { data: lectures }] = await Promise.all([
    supabase
      .from('courses')
      .select('title, code_label, owner_id')
      .eq('id', courseId)
      .maybeSingle(),
    supabase
      .from('lectures')
      .select('id, position, label, title, topics(title, position)')
      .eq('course_id', courseId)
      .order('position'),
  ]);
  const taught = (lectures ?? [])
    .filter((l) => uptoPosition === undefined || l.position <= uptoPosition)
    .map((l) => ({
      label: l.label ?? `Lecture ${l.position}`,
      title: l.title,
      topics: [...(l.topics ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((t) => t.title),
    }));
  return {
    classTitle: course?.title ?? 'This class',
    codeLabel: course?.code_label ?? null,
    teacherName: null,
    taughtSoFar: taught,
  };
}
