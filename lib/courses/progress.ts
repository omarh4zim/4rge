/**
 * Course data helpers shared by the catalog, course page and dashboard.
 * They take the caller's own Supabase client, so RLS decides what is
 * visible: published, released items only for learners.
 */
import type { createClient } from '@/lib/supabase/server';
import { OPTIONAL_KINDS } from '@/lib/courses/path';

type Client = Awaited<ReturnType<typeof createClient>>;

export type Progress = { done: number; total: number; percent: number };

export function percent(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

/** Done/total per course for the signed-in user, over items they can see. */
export async function courseProgress(
  supabase: Client,
  userId: string,
  courseIds: string[]
): Promise<Map<string, Progress>> {
  const out = new Map<string, Progress>();
  if (courseIds.length === 0) return out;

  const { data: items } = await supabase
    .from('course_items')
    .select('id, kind, course_modules!inner(course_id)')
    .in('course_modules.course_id', courseIds);
  // Same counting rule as the path view: materials/replays don't count.
  const courseOf = new Map(
    (items ?? [])
      .filter((i) => !OPTIONAL_KINDS.has(i.kind))
      .map((i) => [i.id, i.course_modules.course_id])
  );

  const { data: progress } = courseOf.size
    ? await supabase
        .from('item_progress')
        .select('item_id')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .in('item_id', [...courseOf.keys()])
    : { data: [] as { item_id: string }[] };

  for (const id of courseIds) out.set(id, { done: 0, total: 0, percent: 0 });
  for (const courseId of courseOf.values()) out.get(courseId)!.total++;
  for (const p of progress ?? []) {
    const courseId = courseOf.get(p.item_id);
    if (courseId) out.get(courseId)!.done++;
  }
  for (const p of out.values()) p.percent = percent(p.done, p.total);
  return out;
}

/** Display names for course owners, from the public profile view. */
export async function teacherNames(
  supabase: Client,
  ownerIds: string[]
): Promise<Map<string, string>> {
  const ids = [...new Set(ownerIds)];
  if (ids.length === 0) return new Map();
  const { data } = await supabase
    .from('public_profiles')
    .select('id, username, display_name')
    .in('id', ids);
  return new Map(
    (data ?? [])
      .filter((p) => p.id)
      .map((p) => [p.id!, p.display_name || `@${p.username}`])
  );
}

/** Only accept a plain hex color from the DB for inline styles. */
export function safeCoverColor(
  color: string | null | undefined
): string | null {
  return color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : null;
}
