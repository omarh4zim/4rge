import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  LeaderboardTable,
  type LeaderboardRow,
} from '@/components/courses/LeaderboardTable';
import { FormMessage } from '@/components/auth/AuthPanel';

export const metadata: Metadata = { title: 'Leaderboard · 4RGE' };

type Props = { searchParams: Promise<{ board?: string }> };

/**
 * Leaderboards (doc 04): global all-time, global weekly, and one per course
 * the user is in. Public profile fields only; served by the leaderboard()
 * RPC, which refuses hidden or foreign course boards. Global boards list
 * opted-in profiles only, plus your own row.
 */
export default async function LeaderboardPage({ searchParams }: Props) {
  const { board = 'all' } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=%2Fleaderboard');

  const [{ data: memberships }, { data: me }] = await Promise.all([
    supabase
      .from('enrollments')
      .select('courses(id, title, code_label, leaderboard_hidden, status)')
      .eq('user_id', user.id)
      .eq('status', 'active'),
    supabase
      .from('profiles')
      .select('public_profile')
      .eq('id', user.id)
      .single(),
  ]);
  const courses = (memberships ?? [])
    .map((m) => m.courses)
    .filter(
      (c): c is NonNullable<typeof c> => Boolean(c) && c!.status === 'published'
    );

  const tabs = [
    { id: 'all', label: 'All time' },
    { id: 'week', label: 'This week' },
    ...courses.map((c) => ({ id: c.id, label: c.code_label || c.title })),
  ];
  const active = tabs.some((t) => t.id === board) ? board : 'all';
  const course = courses.find((c) => c.id === active);

  const { data, error } = await supabase.rpc('leaderboard', {
    p_scope: course ? 'course' : 'global',
    p_period: active === 'week' ? 'week' : 'all',
    p_course_id: course?.id,
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 md:px-6">
      <header>
        <h1 className="text-3xl font-black uppercase tracking-tight">
          Leaderboard
        </h1>
        <p className="mt-2 text-sm text-muted">
          XP from lessons, quizzes and quests. Only usernames, names and avatars
          are shown.
        </p>
      </header>

      <nav
        aria-label="Leaderboards"
        className="flex gap-1 overflow-x-auto border-b-2 border-border"
      >
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={
              t.id === 'all' ? '/leaderboard' : `/leaderboard?board=${t.id}`
            }
            aria-current={active === t.id ? 'page' : undefined}
            className={`-mb-0.5 flex h-11 max-w-56 shrink-0 items-center truncate border-2 border-b-0 px-4 font-mono text-xs font-bold uppercase tracking-widest ${
              active === t.id
                ? 'border-border bg-surface text-cyan'
                : 'border-transparent text-muted hover:text-text'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {!course && me && !me.public_profile && (
        <p className="border-2 border-border bg-surface px-4 py-3 text-sm text-muted">
          Your profile is private, so you&apos;re the only one who sees your row
          here.{' '}
          <Link
            href="/settings#public-profile"
            className="font-bold text-cyan underline underline-offset-4"
          >
            Make it public
          </Link>
        </p>
      )}

      {error?.code === '42501' ? (
        <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
          Your teacher has turned off the leaderboard for this course.
        </p>
      ) : error ? (
        <FormMessage>
          We couldn&apos;t load the leaderboard. Refresh to try again.
        </FormMessage>
      ) : (
        <LeaderboardTable
          rows={(data ?? []) as LeaderboardRow[]}
          caption={tabs.find((t) => t.id === active)!.label + ' leaderboard'}
          xpLabel={
            active === 'week' ? 'XP this week' : course ? 'Course XP' : 'XP'
          }
          emptyText={
            active === 'week'
              ? 'No XP earned this week yet. Finish a lesson to get on the board.'
              : 'No one is on this board yet. Be the first!'
          }
        />
      )}
    </div>
  );
}
