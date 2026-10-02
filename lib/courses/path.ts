/**
 * Course path view model (docs 05, 12). Pure, so it is unit-tested.
 *
 * Node states:
 *   done   – completed by the learner
 *   next   – the first not-done item, in module/item order
 *   due    – not done and has a due date (overdue = past it)
 *   open   – anything else that is released
 * Sections for unreleased modules are `locked` and carry no items: the
 * learner only sees their title and opening date (course_outline RPC).
 * Materials and replays are reference items: there is nothing to complete
 * (doc 04: opening one is worth 0 XP), so they never become `next` and don't
 * count toward progress.
 */

export const OPTIONAL_KINDS: ReadonlySet<string> = new Set([
  'material',
  'replay',
]);

export type OutlineModule = {
  id: string;
  title: string;
  description: string | null;
  position: number;
  release_at: string | null;
  released: boolean;
};

export type PathItemInput = {
  id: string;
  module_id: string;
  kind: string;
  title: string;
  position: number;
  xp: number;
  due_at: string | null;
};

export type NodeState = 'done' | 'next' | 'due' | 'open';

export type PathNode = PathItemInput & {
  state: NodeState;
  overdue: boolean;
};

export type PathSection = {
  id: string;
  title: string;
  description: string | null;
  locked: boolean;
  releaseAt: string | null;
  items: PathNode[];
};

export type CoursePath = {
  sections: PathSection[];
  next: PathNode | null;
  done: number;
  total: number;
};

export function buildPath(
  outline: OutlineModule[],
  items: PathItemInput[],
  completed: ReadonlySet<string>,
  now: Date = new Date()
): CoursePath {
  const modules = [...outline].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id)
  );
  const byModule = new Map<string, PathItemInput[]>();
  for (const item of items) {
    const list = byModule.get(item.module_id) ?? [];
    list.push(item);
    byModule.set(item.module_id, list);
  }

  let next: PathNode | null = null;
  let done = 0;
  let total = 0;
  const sections: PathSection[] = modules.map((m) => {
    if (!m.released) {
      return {
        id: m.id,
        title: m.title,
        description: m.description,
        locked: true,
        releaseAt: m.release_at,
        items: [],
      };
    }
    const nodes = (byModule.get(m.id) ?? [])
      .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
      .map((item): PathNode => {
        const optional = OPTIONAL_KINDS.has(item.kind);
        const isDone = !optional && completed.has(item.id);
        if (!optional) total++;
        if (isDone) done++;
        const overdue =
          !isDone && item.due_at !== null && new Date(item.due_at) < now;
        let state: NodeState = isDone ? 'done' : item.due_at ? 'due' : 'open';
        if (!isDone && !optional && next === null) state = 'next';
        const node = { ...item, state, overdue };
        if (state === 'next') next = node;
        return node;
      });
    return {
      id: m.id,
      title: m.title,
      description: m.description,
      locked: false,
      releaseAt: m.release_at,
      items: nodes,
    };
  });

  return { sections, next, done, total };
}

/** Not-done items with a due date before now + window (overdue included), soonest first. */
export function dueSoon(
  path: CoursePath | undefined,
  windowMs: number,
  now: Date = new Date()
): PathNode[] {
  const limit = now.getTime() + windowMs;
  return (path?.sections ?? [])
    .flatMap((s) => s.items)
    .filter(
      (i) =>
        i.state !== 'done' &&
        i.due_at !== null &&
        new Date(i.due_at).getTime() < limit
    )
    .sort((a, b) => a.due_at!.localeCompare(b.due_at!));
}

type Client = Awaited<
  ReturnType<typeof import('@/lib/supabase/server').createClient>
>;

/**
 * Paths for several courses at once (dashboard): one items query, one
 * outline RPC per course, the user's completed items. RLS scopes all of it.
 */
export async function loadPaths(
  supabase: Client,
  userId: string,
  courseIds: string[]
): Promise<Map<string, CoursePath>> {
  const out = new Map<string, CoursePath>();
  if (courseIds.length === 0) return out;
  const [outlines, { data: items }, { data: done }] = await Promise.all([
    Promise.all(
      courseIds.map((id) =>
        supabase
          .rpc('course_outline', { p_course_id: id })
          .then((r) => [id, r.data ?? []] as const)
      )
    ),
    supabase
      .from('course_items')
      .select(
        'id, module_id, kind, title, position, xp, due_at, course_modules!inner(course_id)'
      )
      .in('course_modules.course_id', courseIds)
      .eq('published', true),
    supabase
      .from('item_progress')
      .select('item_id')
      .eq('user_id', userId)
      .eq('status', 'completed'),
  ]);
  const completed = new Set((done ?? []).map((d) => d.item_id));
  for (const [id, outline] of outlines) {
    const mine = (items ?? []).filter((i) => i.course_modules.course_id === id);
    out.set(id, buildPath(outline, mine, completed));
  }
  return out;
}
