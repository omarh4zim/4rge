import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Level } from '@/components/ui/panel';
import type { Database } from '@/lib/supabase/types';

type Client = SupabaseClient<Database>;

/** Students × published topics with each student's level (owner's client). */
export async function studentGrid(supabase: Client, classId: string) {
  const [roster, topics, progress, attempts] = await Promise.all([
    supabase.rpc('class_roster', { p_course_id: classId }),
    supabase
      .from('topics')
      .select('id, title, position, status, lectures(label, position, status)')
      .eq('course_id', classId),
    supabase
      .from('topic_progress')
      .select('user_id, topic_id, level')
      .eq('course_id', classId),
    supabase
      .from('attempts')
      .select('user_id, passed, created_at')
      .eq('course_id', classId)
      .order('created_at', { ascending: false })
      .limit(10_000),
  ]);
  const cols = (topics.data ?? [])
    .filter(
      (t) => t.status === 'published' && t.lectures?.status === 'published'
    )
    .sort(
      (a, b) =>
        (a.lectures?.position ?? 0) - (b.lectures?.position ?? 0) ||
        a.position - b.position
    )
    .map((t) => ({
      id: t.id,
      title: t.title,
      lecture: t.lectures?.label ?? '',
    }));
  const level = new Map(
    (progress.data ?? []).map((p) => [
      `${p.user_id}:${p.topic_id}`,
      p.level as Level,
    ])
  );
  const last = new Map<string, string>();
  const tries = new Map<string, { n: number; passed: number }>();
  for (const a of attempts.data ?? []) {
    if (!last.has(a.user_id)) last.set(a.user_id, a.created_at);
    const t = tries.get(a.user_id) ?? { n: 0, passed: 0 };
    t.n++;
    if (a.passed) t.passed++;
    tries.set(a.user_id, t);
  }
  const rows = (roster.data ?? [])
    .filter((r) => r.status === 'active')
    .map((r) => {
      const levels = cols.map(
        (c) => level.get(`${r.user_id}:${c.id}`) ?? 'new'
      );
      return {
        userId: r.user_id,
        username: r.username,
        displayName: r.display_name,
        joined: r.enrolled_at,
        lastActive: last.get(r.user_id) ?? null,
        checks: tries.get(r.user_id)?.n ?? 0,
        passed: tries.get(r.user_id)?.passed ?? 0,
        got: levels.filter((l) => l === 'got_it').length,
        levels,
      };
    });
  return { cols, rows, error: roster.error ?? topics.error ?? null };
}

const LEVEL_WORD: Record<Level, string> = {
  new: 'new',
  learning: 'learning',
  got_it: 'got it',
};

function csvCell(v: string | number | null) {
  const s = v === null ? '' : String(v);
  // Neutralize spreadsheet formulas (=, +, -, @) and quote everything.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function gridCsv(g: Awaited<ReturnType<typeof studentGrid>>) {
  const head = [
    'Username',
    'Name',
    'Topics got',
    'Checks run',
    'Checks passed',
    'Last active',
    ...g.cols.map((c) => `${c.lecture}: ${c.title}`),
  ];
  const lines = [head.map(csvCell).join(',')];
  for (const r of g.rows) {
    lines.push(
      [
        r.username,
        r.displayName,
        r.got,
        r.checks,
        r.passed,
        r.lastActive?.slice(0, 10) ?? '',
        ...r.levels.map((l) => LEVEL_WORD[l]),
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return '﻿' + lines.join('\r\n');
}
