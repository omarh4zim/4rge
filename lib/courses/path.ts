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
 */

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
        total++;
        const isDone = completed.has(item.id);
        if (isDone) done++;
        const overdue =
          !isDone && item.due_at !== null && new Date(item.due_at) < now;
        let state: NodeState = isDone ? 'done' : item.due_at ? 'due' : 'open';
        if (!isDone && next === null) state = 'next';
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
