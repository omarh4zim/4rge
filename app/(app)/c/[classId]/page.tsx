import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { TemperBar } from '@/components/student/TemperBar';
import { buttonVariants } from '@/components/ui/button';
import { Chip, LevelMark, LEVEL_TEXT, Panel } from '@/components/ui/panel';
import { EmptyState, ErrorState, Notice } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';
import { classMap } from '@/lib/student/queries';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ classId: string }>;
}): Promise<Metadata> {
  const { classId } = await params;
  const { supabase } = await requireOnboardedUser();
  const { data } = await supabase
    .from('courses')
    .select('title')
    .eq('id', classId)
    .maybeSingle();
  return { title: data?.title ?? 'Class' };
}

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export default async function ClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string }>;
  searchParams: Promise<{ joined?: string }>;
}) {
  const [{ classId }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(classId)) notFound();
  const { supabase, user } = await requireOnboardedUser();
  const data = await classMap(supabase, classId, user.id);
  if ('notFound' in data) notFound();
  if ('error' in data)
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-8">
        <ErrorState>
          This class didn&apos;t load. Refresh the page to try again.
        </ErrorState>
      </div>
    );

  const { course, lectures, next, totals, exams, isOwner } = data;
  const upcomingExams = exams.filter((e) => e.status === 'published');

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8 sm:py-12">
      {sp.joined === '1' && (
        <Notice tone="success" className="mb-6">
          You joined {course.title}. Start with any topic; nothing is locked.
        </Notice>
      )}
      {isOwner && (
        <Notice tone="warn" className="mb-6">
          You&apos;re previewing your own class. Drafts are shown and your
          practice isn&apos;t recorded.
        </Notice>
      )}

      <header className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
        <div>
          <p className="text-[15px] text-muted">
            {[course.code_label, course.term].filter(Boolean).join(', ')}
          </p>
          <h1 className="mt-1 text-[clamp(48px,7vw,84px)] leading-[0.9]">
            {course.title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <TemperBar
              total={totals.topics}
              got={totals.got}
              learning={totals.learning}
              className="max-w-sm flex-1 basis-56"
            />
            <p className="text-[14px] text-muted">
              {totals.got} of {totals.topics} topics got
            </p>
          </div>
        </div>
        {next && (
          <Panel tone="heat" className="p-5">
            <p className="text-[13.5px] text-muted">
              {next.level === 'learning'
                ? 'Pick up where you left off'
                : 'Next up'}
            </p>
            <p className="mt-1 font-display text-[28px] font-extrabold leading-tight">
              {next.title}
            </p>
            <p className="text-[14px] text-muted">{next.lectureLabel}</p>
            <Link
              href={`/c/${classId}/t/${next.topicId}`}
              className={cn(buttonVariants({ variant: 'heat' }), 'mt-4 w-full')}
            >
              Continue <ArrowRight aria-hidden="true" />
            </Link>
          </Panel>
        )}
      </header>

      {upcomingExams.length > 0 && (
        <section aria-label="Exam prep" className="mt-10 flex flex-wrap gap-3">
          {upcomingExams.map((e) => (
            <Link
              key={e.id}
              href={`/c/${classId}/exams/${e.id}`}
              className="group inline-flex items-center gap-3 rounded-[var(--radius-lg)] border border-straw/35 bg-straw/8 px-4 py-3 hover:border-straw/70"
            >
              <CalendarClock className="size-5 text-straw" aria-hidden="true" />
              <span>
                <span className="block font-bold">Get ready for {e.title}</span>
                <span className="block text-[13px] text-muted">
                  {e.exam_date ? formatDate(e.exam_date) : 'Practice set'},{' '}
                  {e.question_count} questions
                </span>
              </span>
            </Link>
          ))}
        </section>
      )}

      <section aria-labelledby="topics-title" className="mt-14">
        <h2 id="topics-title" className="sr-only">
          Topics by lecture
        </h2>
        {lectures.length === 0 ? (
          <EmptyState title="Nothing published yet">
            Your teacher hasn&apos;t published a lecture here yet. As soon as
            they do, its topics show up on this page.
          </EmptyState>
        ) : (
          <ol className="relative space-y-3">
            <span
              aria-hidden="true"
              className="absolute bottom-6 left-[19px] top-6 w-px bg-line sm:left-[23px]"
            />
            {lectures.map((l) => {
              const fresh = l.fresh;
              const got = l.topics.filter((t) => t.level === 'got_it').length;
              return (
                <li
                  key={l.id}
                  className="relative grid grid-cols-[40px_minmax(0,1fr)] gap-4 sm:grid-cols-[48px_minmax(0,1fr)]"
                >
                  <div
                    className={cn(
                      'z-10 mt-5 flex size-10 items-center justify-center rounded-full border font-display text-[18px] font-extrabold sm:size-12 sm:text-[20px]',
                      got > 0 && got === l.topics.length
                        ? 'border-temper/60 bg-temper/15 text-[#cfdcff]'
                        : fresh
                          ? 'border-ember/60 bg-ember/15 text-[#ffd2bd] shadow-[0_0_14px_rgb(255_106_43/0.35)]'
                          : 'border-line bg-surface text-muted'
                    )}
                    aria-hidden="true"
                  >
                    {/\d+[A-Za-z]?/.exec(l.label)?.[0] ?? l.position}
                  </div>
                  <Panel className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="text-[14px] text-muted">{l.label}</p>
                      {fresh && <Chip tone="ember">New this week</Chip>}
                      {l.status === 'draft' && <Chip tone="straw">Draft</Chip>}
                      <p className="ml-auto text-[13px] text-faint">
                        {got} of {l.topics.length} got
                      </p>
                    </div>
                    <h3 className="mt-1 text-[clamp(26px,3vw,34px)]">
                      {l.title}
                    </h3>
                    {l.summary && (
                      <p className="mt-2 max-w-3xl text-[15px] text-muted">
                        {l.summary}
                      </p>
                    )}
                    {l.topics.length > 0 && (
                      <ul className="mt-5 flex flex-wrap gap-2">
                        {l.topics.map((t) => (
                          <li key={t.id}>
                            <Link
                              href={`/c/${classId}/t/${t.id}`}
                              className={cn(
                                'inline-flex min-h-11 items-center gap-2.5 rounded-full border py-2 pl-3.5 pr-4 text-[14.5px] transition-colors',
                                t.level === 'got_it'
                                  ? 'border-temper/40 bg-temper/8 hover:border-temper/70'
                                  : t.level === 'learning'
                                    ? 'border-ember/40 bg-ember/8 hover:border-ember/70'
                                    : 'border-line bg-raised/60 hover:border-line-strong'
                              )}
                            >
                              <LevelMark level={t.level} size="sm" />
                              <span>{t.title}</span>
                              <span className="sr-only">
                                ({LEVEL_TEXT[t.level]})
                              </span>
                              {t.status === 'draft' && (
                                <span className="text-[12px] text-straw">
                                  draft
                                </span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
