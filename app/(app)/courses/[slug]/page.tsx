import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Radio, ArrowRight, Megaphone } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCourse, itemHref } from '@/lib/courses/load';
import { buildPath } from '@/lib/courses/path';
import { teacherNames, safeCoverColor } from '@/lib/courses/progress';
import { PathView } from '@/components/courses/PathView';
import { ProgressRing } from '@/components/courses/ProgressRing';
import { EnrollButton } from '@/components/courses/EnrollButton';
import {
  LeaderboardTable,
  type LeaderboardRow,
} from '@/components/courses/LeaderboardTable';
import { Markdown } from '@/components/content/Markdown';
import { FormMessage } from '@/components/auth/AuthPanel';

const TABS = [
  { id: 'path', label: 'Path' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'leaderboard', label: 'Leaderboard' },
] as const;
type Tab = (typeof TABS)[number]['id'];

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; joined?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  let name = slug;
  try {
    name = decodeURIComponent(slug);
  } catch {
    // malformed escape: keep the raw slug for the title
  }
  return { title: `${name} · 4RGE` };
}

const dateFmt = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export default async function CoursePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { tab: rawTab, joined } = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === rawTab) ? (rawTab as Tab) : 'path';

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/courses/${slug}`)}`);

  const course = await getCourse(slug, user.id);
  if (!course) notFound();
  const member = course.enrolled || course.isOwner;

  const [
    { data: outline },
    { data: items },
    { data: done },
    names,
    { data: live },
  ] = await Promise.all([
    supabase.rpc('course_outline', { p_course_id: course.id }),
    supabase
      .from('course_items')
      .select(
        'id, module_id, kind, title, position, xp, due_at, course_modules!inner(course_id)'
      )
      .eq('course_modules.course_id', course.id)
      .eq('published', true),
    supabase
      .from('item_progress')
      .select('item_id')
      .eq('user_id', user.id)
      .eq('status', 'completed'),
    teacherNames(supabase, [course.ownerId]),
    member
      ? supabase
          .from('live_sessions')
          .select('id, title')
          .eq('course_id', course.id)
          .eq('status', 'live')
          .limit(1)
      : Promise.resolve({ data: [] as { id: string; title: string | null }[] }),
  ]);

  const path = buildPath(
    outline ?? [],
    items ?? [],
    new Set((done ?? []).map((d) => d.item_id))
  );
  const percent = path.total ? Math.round((path.done / path.total) * 100) : 0;
  const teacher = names.get(course.ownerId);
  const color = safeCoverColor(course.coverColor) ?? 'var(--color-cyan)';
  const liveNow = live?.[0];
  const base = `/courses/${encodeURIComponent(course.slug)}`;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 md:px-6">
      {joined && course.enrolled && (
        <FormMessage tone="success">
          You&apos;re in. Welcome to {course.title}!
        </FormMessage>
      )}

      <header className="border-2 border-border bg-surface [box-shadow:var(--shadow-brutal)]">
        <div
          className="h-2 border-b-2 border-border"
          style={{ background: color }}
          aria-hidden
        />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            {(course.codeLabel || course.term) && (
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-muted">
                {[course.codeLabel, course.term].filter(Boolean).join(' · ')}
              </p>
            )}
            <h1 className="text-2xl font-black leading-tight sm:text-3xl">
              {course.title}
            </h1>
            {teacher && <p className="text-sm text-muted">with {teacher}</p>}
            {course.description && (
              <p className="max-w-2xl text-sm text-text/85">
                {course.description}
              </p>
            )}
          </div>
          {member ? (
            <div className="flex items-center gap-3 sm:flex-col sm:items-end">
              <ProgressRing
                percent={percent}
                size={72}
                label="Course progress"
              />
              <p className="font-mono text-xs uppercase tracking-widest text-muted">
                {path.done} / {path.total} done
              </p>
            </div>
          ) : course.visibility === 'public' ? (
            <EnrollButton courseId={course.id} title={course.title} />
          ) : null}
        </div>
        {member && path.next && (
          <Link
            href={itemHref(course.slug, path.next.id)}
            className="group flex items-center justify-between gap-3 border-t-2 border-border px-5 py-3 hover:bg-elevated"
          >
            <span className="min-w-0">
              <span className="block font-mono text-[10px] uppercase tracking-widest text-cyan">
                {path.done === 0 ? 'Start here' : 'Continue'}
              </span>
              <span className="block truncate font-bold">
                {path.next.title}
              </span>
            </span>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-muted group-hover:text-cyan"
              aria-hidden
            />
          </Link>
        )}
      </header>

      {liveNow && (
        <div
          role="status"
          className="flex items-center gap-3 border-2 border-magenta bg-magenta/10 px-4 py-3 [box-shadow:var(--shadow-brutal-red)]"
        >
          <Radio
            className="h-5 w-5 shrink-0 text-magenta motion-safe:animate-pulse"
            aria-hidden
          />
          <p className="text-sm">
            <span className="font-bold text-magenta">Live now:</span>{' '}
            {liveNow.title || `${course.title} class`}. Joining live classes
            arrives soon.
          </p>
        </div>
      )}

      {!member && course.visibility === 'public' && (
        <FormMessage tone="info">
          You&apos;re previewing this course. Enroll to save your progress and
          earn XP.
        </FormMessage>
      )}

      <nav
        aria-label="Course sections"
        className="flex gap-1 overflow-x-auto border-b-2 border-border"
      >
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === 'path' ? base : `${base}?tab=${t.id}`}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`-mb-0.5 flex h-11 shrink-0 items-center border-2 border-b-0 px-4 font-mono text-xs font-bold uppercase tracking-widest ${
              tab === t.id
                ? 'border-border bg-surface text-cyan'
                : 'border-transparent text-muted hover:text-text'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <section aria-label={TABS.find((t) => t.id === tab)!.label}>
        {tab === 'path' && <PathView path={path} slug={course.slug} />}
        {tab === 'announcements' && (
          <Announcements courseId={course.id} member={member} />
        )}
        {tab === 'leaderboard' && (
          <CourseLeaderboard courseId={course.id} member={member} />
        )}
      </section>
    </div>
  );
}

async function Announcements({
  courseId,
  member,
}: {
  courseId: string;
  member: boolean;
}) {
  if (!member)
    return (
      <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
        Enroll to see announcements from your teacher.
      </p>
    );
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('course_announcements')
    .select('id, body_md, created_at')
    .eq('course_id', courseId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error)
    return (
      <FormMessage>
        We couldn&apos;t load announcements. Refresh to try again.
      </FormMessage>
    );
  if (!data?.length)
    return (
      <p className="flex flex-col items-center gap-2 border-2 border-dashed border-border p-8 text-center text-sm text-muted">
        <Megaphone className="h-6 w-6" aria-hidden />
        No announcements yet.
      </p>
    );
  return (
    <ul className="space-y-4">
      {data.map((a) => (
        <li key={a.id} className="border-2 border-border bg-surface p-4">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted">
            {dateFmt.format(new Date(a.created_at))}
          </p>
          <Markdown>{a.body_md}</Markdown>
        </li>
      ))}
    </ul>
  );
}

async function CourseLeaderboard({
  courseId,
  member,
}: {
  courseId: string;
  member: boolean;
}) {
  if (!member)
    return (
      <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
        Enroll to see how you compare with classmates.
      </p>
    );
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('leaderboard', {
    p_scope: 'course',
    p_period: 'all',
    p_course_id: courseId,
  });
  if (error?.code === '42501')
    return (
      <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
        Your teacher has turned off the leaderboard for this course.
      </p>
    );
  if (error)
    return (
      <FormMessage>
        We couldn&apos;t load the leaderboard. Refresh to try again.
      </FormMessage>
    );
  return (
    <LeaderboardTable
      rows={(data ?? []) as LeaderboardRow[]}
      caption="Course leaderboard"
      emptyText="No one has earned XP in this course yet. Be the first!"
    />
  );
}
