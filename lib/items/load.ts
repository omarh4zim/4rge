/**
 * Loads one course item for the item viewer. RLS decides visibility
 * (published + released, or the owner); anything not visible, or an item
 * that isn't in the course named by the URL, is a 404.
 */
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { getCourse, type LoadedCourse } from '@/lib/courses/load';
import { buildPath } from '@/lib/courses/path';

type Client = Awaited<ReturnType<typeof createClient>>;

export type LoadedItem = {
  id: string;
  kind: 'lesson' | 'material' | 'practice' | 'quest' | 'quiz' | 'replay';
  title: string;
  xp: number;
  dueAt: string | null;
  bodyMd: string | null;
  materialPath: string | null;
  starterCode: string | null;
  quiz: unknown;
  moduleTitle: string;
  quest: {
    track: string;
    instructionsMd: string;
    starterCode: string;
    visibleChecks: unknown;
  } | null;
};

export type ItemContext = {
  course: LoadedCourse;
  item: LoadedItem;
  completed: boolean;
  draftCode: string | null;
  prevId: string | null;
  nextId: string | null;
};

export async function loadItem(
  supabase: Client,
  slug: string,
  itemId: string,
  userId: string
): Promise<ItemContext | null> {
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) return null;
  const course = await getCourse(slug, userId);
  if (!course) return null;

  const { data: row } = await supabase
    .from('course_items')
    .select(
      'id, kind, title, xp, due_at, body_md, material_path, starter_code, quiz, published, course_modules!inner(title, course_id), quests(track, instructions_md, starter_code, visible_checks)'
    )
    .eq('id', itemId)
    .maybeSingle();
  if (!row || row.course_modules.course_id !== course.id) return null;
  if (!row.published && !course.isOwner) return null;

  const [{ data: progress }, { data: outline }, { data: siblings }] =
    await Promise.all([
      supabase
        .from('item_progress')
        .select('status, draft_code')
        .eq('user_id', userId)
        .eq('item_id', itemId)
        .maybeSingle(),
      supabase.rpc('course_outline', { p_course_id: course.id }),
      supabase
        .from('course_items')
        .select(
          'id, module_id, kind, title, position, xp, due_at, course_modules!inner(course_id)'
        )
        .eq('course_modules.course_id', course.id)
        .eq('published', true),
    ]);

  const order = buildPath(
    outline ?? [],
    siblings ?? [],
    new Set()
  ).sections.flatMap((s) => s.items.map((i) => i.id));
  const at = order.indexOf(itemId);

  const q = row.quests;
  return {
    course,
    item: {
      id: row.id,
      kind: row.kind,
      title: row.title,
      xp: row.xp,
      dueAt: row.due_at,
      bodyMd: row.body_md,
      materialPath: row.material_path,
      starterCode: row.starter_code,
      quiz: row.quiz,
      moduleTitle: row.course_modules.title,
      quest: q
        ? {
            track: q.track,
            instructionsMd: q.instructions_md,
            starterCode: q.starter_code,
            visibleChecks: q.visible_checks,
          }
        : null,
    },
    completed: progress?.status === 'completed',
    draftCode: progress?.draft_code ?? null,
    prevId: at > 0 ? order[at - 1] : null,
    nextId: at >= 0 && at < order.length - 1 ? order[at + 1] : null,
  };
}

/** Per-request cached (see getCourse). */
export const getItem = cache(
  async (slug: string, itemId: string, userId: string) =>
    loadItem(await createClient(), slug, itemId, userId)
);
