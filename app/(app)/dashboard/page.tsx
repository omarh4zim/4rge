/**
 * Dashboard (doc 05 §4): every enrolled course with progress and its next
 * item, what's due soon, a live banner, the XP/streak/rank strip and recent
 * achievements. Empty state: Browse courses, Enter class code, Sandbox.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  BookOpen,
  Clock,
  Code2,
  Flame,
  Radio,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { CourseCard } from '@/components/courses/CourseCard';
import { JoinCodeBox } from '@/components/courses/JoinCodeBox';
import { ItemKindIcon } from '@/components/courses/ItemKindIcon';
import { dueSoon, loadPaths } from '@/lib/courses/path';
import { itemHref } from '@/lib/courses/load';
import { percent, teacherNames } from '@/lib/courses/progress';
import { computeRank } from '@/lib/gamification/rank';
import { achievementFor } from '@/lib/gamification/achievements';

export const metadata: Metadata = { title: 'Dashboard · 4RGE' };

const DUE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const dueFmt = new Intl.DateTimeFormat('en', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function Stat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 border-2 border-border bg-surface px-4 py-3">
      <span className={tone} aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
          {label}
        </p>
        <p className={`truncate font-mono text-lg font-black ${tone}`}>
          {value}
        </p>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [
    { data: profile, error: profileError },
    { data: enrollments, error: enrollError },
    { data: badges, error: badgeError },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'username, display_name, total_xp, current_streak, longest_streak'
      )
      .eq('id', user.id)
      .single(),
    supabase
      .from('enrollments')
      .select(
        'enrolled_at, courses(id, slug, title, code_label, description, term, cover_color, owner_id, status)'
      )
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('enrolled_at', { ascending: false }),
    supabase
      .from('user_achievements')
      .select('achievement_id, earned_at')
      .eq('user_id', user.id)
      .order('earned_at', { ascending: false })
      .limit(3),
  ]);

  // A failed query must show the error state, not the "Get started" empty
  // state (R3 verifier): error.tsx renders it with a retry.
  if (profileError || enrollError || badgeError) {
    throw new Error('dashboard: could not load profile, enrollments or badges');
  }

  const courses = (enrollments ?? [])
    .map((e) => e.courses)
    .filter(
      (c): c is NonNullable<typeof c> => Boolean(c) && c!.status === 'published'
    );
  const ids = courses.map((c) => c.id);
  const [paths, names, { data: live }] = await Promise.all([
    loadPaths(supabase, user.id, ids),
    teacherNames(
      supabase,
      courses.map((c) => c.owner_id)
    ),
    ids.length
      ? supabase
          .from('live_sessions')
          .select('id, course_id, title')
          .in('course_id', ids)
          .eq('status', 'live')
      : Promise.resolve({
          data: [] as { id: string; course_id: string; title: string | null }[],
        }),
  ]);

  const dueItems = courses
    .flatMap((c) =>
      dueSoon(paths.get(c.id), DUE_WINDOW_MS).map((i) => ({ ...i, course: c }))
    )
    .sort((a, b) => a.due_at!.localeCompare(b.due_at!))
    .slice(0, 6);

  const xp = profile?.total_xp ?? 0;
  const { rank, level, progressToNext, nextLevelXp } = computeRank(xp);
  const name = profile?.display_name || profile?.username || 'there';
  const liveCourse = live?.[0]
    ? courses.find((c) => c.id === live[0].course_id)
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 md:px-6">
      <header>
        <h1 className="text-2xl font-black sm:text-3xl">
          Welcome back, {name}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {courses.length
            ? 'Pick up where you left off.'
            : 'Start a course or join your class to get going.'}
        </p>
      </header>

      {liveCourse && (
        <Link
          href={`/courses/${encodeURIComponent(liveCourse.slug)}`}
          className="flex items-center gap-3 border-2 border-magenta bg-magenta/10 px-4 py-3 [box-shadow:var(--shadow-brutal-red)] hover:bg-magenta/20"
        >
          <Radio
            className="h-5 w-5 shrink-0 text-magenta motion-safe:animate-pulse"
            aria-hidden
          />
          <span className="text-sm">
            <span className="font-bold text-magenta">Live now:</span>{' '}
            {liveCourse.title}
          </span>
        </Link>
      )}

      <section
        aria-label="Your stats"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Stat
          icon={<Zap className="h-5 w-5" />}
          label="Total XP"
          value={xp.toLocaleString()}
          tone="text-green"
        />
        <Stat
          icon={<Flame className="h-5 w-5" />}
          label="Streak"
          value={`${profile?.current_streak ?? 0} day${profile?.current_streak === 1 ? '' : 's'}`}
          tone="text-magenta"
        />
        <Stat
          icon={<Star className="h-5 w-5" />}
          label="Rank"
          value={rank}
          tone="text-amber"
        />
        <div className="border-2 border-border bg-surface px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Level {level}
          </p>
          <div
            className="mt-2 h-3 border-2 border-border bg-bg"
            role="progressbar"
            aria-label={`Progress to level ${level + 1}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressToNext}
          >
            <div
              className="h-full bg-cyan"
              style={{ width: `${progressToNext}%` }}
            />
          </div>
          <p className="mt-1 font-mono text-[10px] text-muted">
            {(nextLevelXp - xp).toLocaleString()} XP to level {level + 1}
          </p>
        </div>
      </section>

      {courses.length === 0 ? (
        <section aria-labelledby="get-started" className="space-y-4">
          <h2
            id="get-started"
            className="font-mono text-sm font-black uppercase tracking-widest text-muted"
          >
            Get started
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-4 border-2 border-border bg-surface p-6 [box-shadow:var(--shadow-brutal)]">
              <BookOpen className="h-8 w-8 text-cyan" aria-hidden />
              <h3 className="text-xl font-black uppercase">Browse courses</h3>
              <p className="text-sm text-muted">
                Free Dart and Flutter courses you can start right now.
              </p>
              <Link
                href="/courses"
                className="mt-auto inline-flex h-11 w-fit items-center border-2 border-cyan bg-cyan px-5 font-mono text-xs font-bold uppercase tracking-widest text-black press-down [box-shadow:var(--shadow-brutal-white)]"
              >
                Browse courses
              </Link>
            </div>
            <div className="flex flex-col gap-4 border-2 border-border bg-surface p-6 [box-shadow:var(--shadow-brutal)]">
              <h3 className="text-xl font-black uppercase">Enter class code</h3>
              <p className="text-sm text-muted">
                Your teacher shared a code? Type it here.
              </p>
              <JoinCodeBox signedIn compact />
            </div>
          </div>
          <Link
            href="/sandbox"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted hover:text-cyan"
          >
            <Code2 className="h-4 w-4" aria-hidden /> Or open the sandbox
          </Link>
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <section aria-labelledby="your-courses" className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="your-courses"
                className="font-mono text-sm font-black uppercase tracking-widest text-muted"
              >
                Your courses
              </h2>
              <Link
                href="/courses"
                className="font-mono text-xs uppercase tracking-widest text-cyan hover:underline"
              >
                Find more
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {courses.map((c) => {
                const path = paths.get(c.id);
                return (
                  <CourseCard
                    key={c.id}
                    course={{
                      id: c.id,
                      slug: c.slug,
                      title: c.title,
                      codeLabel: c.code_label,
                      description: null,
                      term: c.term,
                      coverColor: c.cover_color,
                      teacher: names.get(c.owner_id) ?? null,
                      itemCount: path?.total ?? 0,
                    }}
                    progress={{
                      done: path?.done ?? 0,
                      total: path?.total ?? 0,
                      percent: percent(path?.done ?? 0, path?.total ?? 0),
                    }}
                    nextItem={
                      path?.next
                        ? {
                            title: path.next.title,
                            href: itemHref(c.slug, path.next.id),
                          }
                        : null
                    }
                  />
                );
              })}
            </div>
          </section>

          <aside className="space-y-6">
            <section
              aria-labelledby="due-soon"
              className="border-2 border-border bg-surface"
            >
              <h2
                id="due-soon"
                className="flex items-center gap-2 border-b-2 border-border px-4 py-3 font-mono text-xs font-black uppercase tracking-widest text-amber"
              >
                <Clock className="h-4 w-4" aria-hidden /> Due soon
              </h2>
              {dueItems.length === 0 ? (
                <p className="px-4 py-4 text-sm text-muted">
                  Nothing due in the next 7 days.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {dueItems.map((i) => (
                    <li key={i.id}>
                      <Link
                        href={itemHref(i.course.slug, i.id)}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-elevated"
                      >
                        <ItemKindIcon
                          kind={i.kind}
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold">
                            {i.title}
                          </span>
                          <span className="block truncate text-xs text-muted">
                            {i.course.title}
                          </span>
                          <span
                            className={`block font-mono text-[10px] uppercase ${i.overdue ? 'text-danger' : 'text-amber'}`}
                          >
                            {i.overdue ? 'Overdue · ' : ''}
                            {dueFmt.format(new Date(i.due_at!))}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              aria-labelledby="recent-badges"
              className="border-2 border-border bg-surface"
            >
              <h2
                id="recent-badges"
                className="flex items-center gap-2 border-b-2 border-border px-4 py-3 font-mono text-xs font-black uppercase tracking-widest text-cyan"
              >
                <Trophy className="h-4 w-4" aria-hidden /> Recent achievements
              </h2>
              {badges?.length ? (
                <ul className="divide-y divide-border">
                  {badges.map((b) => {
                    const a = achievementFor(b.achievement_id);
                    return (
                      <li
                        key={b.achievement_id}
                        className="flex items-center gap-3 px-4 py-3"
                      >
                        <span className="text-xl" aria-hidden>
                          {a.icon}
                        </span>
                        <span>
                          <span className="block text-sm font-bold">
                            {a.title}
                          </span>
                          <span className="block text-xs text-muted">
                            {a.description}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="px-4 py-4 text-sm text-muted">
                  Your badges show up here as you learn.
                </p>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
