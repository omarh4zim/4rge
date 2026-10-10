import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDashed,
  Link2,
  PencilLine,
} from 'lucide-react';
import { Markdown } from '@/components/content/Markdown';
import { ExampleCard } from '@/components/student/topic/ExampleCard';
import { FlagButton } from '@/components/student/topic/FlagButton';
import { MarkOpened } from '@/components/student/topic/MarkOpened';
import { QuickChecks } from '@/components/student/topic/QuickChecks';
import { SlideRefs } from '@/components/student/topic/SlideRefs';
import { TutorDock } from '@/components/student/tutor/TutorDock';
import { Chip, LevelMark, LEVEL_TEXT } from '@/components/ui/panel';
import { EmptyState, ErrorState, Notice } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';
import { KIND_TEXT } from '@/lib/student/labels';
import { topicRoom } from '@/lib/student/queries';
import { questionsToday } from '@/lib/tutor/context';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topicId: string }>;
}): Promise<Metadata> {
  const { topicId } = await params;
  const { supabase } = await requireOnboardedUser();
  const { data } = await supabase
    .from('topics')
    .select('title')
    .eq('id', topicId)
    .maybeSingle();
  return { title: data?.title ?? 'Topic' };
}

function Difficulty({ n }: { n: number }) {
  return (
    <span
      className="inline-flex gap-1"
      role="img"
      aria-label={`Difficulty ${n} of 3`}
    >
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 w-3 rounded-full',
            i <= n ? 'bg-ember' : 'bg-line'
          )}
        />
      ))}
    </span>
  );
}

/** Wide screens: every part of the topic, one click away, beside the lesson. */
function Outline({
  sections,
  hasChecks,
  examples,
  practiceCount,
}: {
  sections: string[];
  hasChecks: boolean;
  examples: { id: string; title: string }[];
  practiceCount: number;
}) {
  const link =
    'block rounded-md px-2.5 py-1.5 text-[13.5px] leading-snug text-muted hover:bg-raised hover:text-text';
  const group =
    'block px-2.5 pb-1 pt-4 font-display text-[18px] font-extrabold text-text first:pt-0';
  return (
    <nav
      aria-label="On this page"
      className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-1"
    >
      <a href="#understand" className={group}>
        Understand
      </a>
      {sections.map((h, i) => (
        <a key={i} href={`#section-${i + 1}`} className={link}>
          {h}
        </a>
      ))}
      {hasChecks && (
        <a href="#check-yourself" className={link}>
          Check yourself
        </a>
      )}
      <a href="#examples" className={group}>
        Examples
      </a>
      {examples.map((e) => (
        <a key={e.id} href={`#example-${e.id}`} className={link}>
          {e.title}
        </a>
      ))}
      <a href="#practice" className={group}>
        Practice ({practiceCount})
      </a>
    </nav>
  );
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ classId: string; topicId: string }>;
}) {
  const { classId, topicId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(classId) || !/^[0-9a-f-]{36}$/.test(topicId))
    notFound();
  const { supabase, user } = await requireOnboardedUser();
  const data = await topicRoom(supabase, classId, topicId, user.id);
  if ('notFound' in data) notFound();
  if ('error' in data)
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-8">
        <ErrorState>
          This topic didn&apos;t load. Refresh the page to try again.
        </ErrorState>
      </div>
    );
  const {
    topic,
    lecture,
    slides,
    examples,
    exercises,
    prev,
    next,
    course,
    isOwner,
  } = data;

  return (
    <div className="mx-auto grid w-full max-w-[1920px] gap-10 px-4 py-8 sm:px-8 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[230px_minmax(0,1fr)_400px]">
      {!isOwner && <MarkOpened topicId={topic.id} />}
      <aside className="hidden min-w-0 pt-24 2xl:block">
        <Outline
          sections={topic.sections.map((s) => s.heading)}
          hasChecks={topic.checks.length > 0}
          examples={examples.map((e) => ({ id: e.id, title: e.title }))}
          practiceCount={exercises.length}
        />
      </aside>
      <article className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-[14px] text-muted">
          <Link
            href={`/c/${classId}`}
            className="inline-flex items-center gap-1.5 rounded-md hover:text-text"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {course.title}
          </Link>
          <span className="mx-2 text-faint">/</span>
          <span>{lecture.label}</span>
        </nav>

        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-3">
            <LevelMark level={topic.level} />
            <Chip
              tone={
                topic.level === 'got_it'
                  ? 'temper'
                  : topic.level === 'learning'
                    ? 'ember'
                    : 'raw'
              }
            >
              {LEVEL_TEXT[topic.level]}
            </Chip>
            {topic.status === 'draft' && <Chip tone="straw">Draft</Chip>}
            {!isOwner && (
              <span className="ml-auto">
                <FlagButton
                  classId={classId}
                  topicId={topic.id}
                  userId={user.id}
                />
              </span>
            )}
          </div>
          <h1 className="mt-3 text-[clamp(48px,7vw,84px)] leading-[0.9]">
            {topic.title}
          </h1>
          {topic.summary && (
            <p className="mt-4 max-w-2xl text-[18px] text-muted">
              {topic.summary}
            </p>
          )}
          {topic.bridges.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-[14px] text-muted">Builds on</span>
              {topic.bridges.map((b, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-[13.5px]"
                  title={b.why}
                >
                  <Link2 className="size-3.5 text-straw" aria-hidden="true" />
                  {b.title}
                  <span className="text-faint">({b.lecture_label})</span>
                </span>
              ))}
            </div>
          )}
        </header>

        <nav
          aria-label="On this page"
          className="sticky top-16 z-20 -mx-4 mt-8 flex gap-1 border-b border-line bg-bg/90 px-4 backdrop-blur-md sm:-mx-8 sm:px-8 2xl:hidden"
        >
          {[
            ['understand', 'Understand'],
            ['examples', `Examples (${examples.length})`],
            ['practice', `Practice (${exercises.length})`],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-t-md px-3 py-3 text-[14.5px] font-bold text-muted hover:text-text"
            >
              {label}
            </a>
          ))}
        </nav>

        <section
          id="understand"
          aria-labelledby="understand-title"
          className="scroll-mt-32 pt-10"
        >
          <h2 id="understand-title" className="text-[40px]">
            Understand
          </h2>
          {topic.sections.length === 0 ? (
            <EmptyState title="Being prepared" className="mt-6">
              The explanation for this topic isn&apos;t ready yet. Try the
              examples, or ask the tutor.
            </EmptyState>
          ) : (
            <div className="mt-6 max-w-[900px] space-y-10">
              {topic.sections.map((s, i) => (
                <div key={i} id={`section-${i + 1}`} className="scroll-mt-32">
                  <h3 className="text-[30px]">{s.heading}</h3>
                  <Markdown className="mt-3" runnable>
                    {s.body}
                  </Markdown>
                  <SlideRefs
                    numbers={s.slides}
                    slides={slides}
                    lectureLabel={lecture.label}
                  />
                </div>
              ))}
            </div>
          )}
          {topic.checks.length > 0 && (
            <div
              id="check-yourself"
              className="mt-10 max-w-[900px] scroll-mt-32"
            >
              <h3 className="text-[28px]">Check yourself</h3>
              <p className="mt-1 text-[15px] text-muted">
                Quick questions like the ones on the exam. Nothing is recorded.
              </p>
              <div className="mt-5">
                <QuickChecks checks={topic.checks} />
              </div>
            </div>
          )}
        </section>

        <section
          id="examples"
          aria-labelledby="examples-title"
          className="scroll-mt-32 pt-16"
        >
          <h2 id="examples-title" className="text-[40px]">
            Examples
          </h2>
          {examples.length === 0 ? (
            <EmptyState title="No examples here" className="mt-6">
              This topic has no code examples. Head to Practice, or ask the
              tutor for one.
            </EmptyState>
          ) : (
            <div className="mt-6 space-y-6">
              {examples.map((e) => (
                <div key={e.id} id={`example-${e.id}`} className="scroll-mt-32">
                  <ExampleCard
                    example={e}
                    slides={slides}
                    lectureLabel={lecture.label}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <section
          id="practice"
          aria-labelledby="practice-title"
          className="scroll-mt-32 pt-16"
        >
          <h2 id="practice-title" className="text-[40px]">
            Practice
          </h2>
          <p className="mt-2 max-w-2xl text-[15.5px] text-muted">
            {exercises.length > 0 &&
            exercises.every((x) => x.kind === 'explain')
              ? 'Put each idea in your own words. Answer them all to mark the topic as got.'
              : 'Easiest first. Each one is checked by running your code for real. Take them in any order; pass two to mark the topic as got.'}
          </p>
          {exercises.length === 0 ? (
            <EmptyState title="No exercises yet" className="mt-6">
              Your teacher hasn&apos;t published exercises for this topic.
            </EmptyState>
          ) : (
            <ol className="mt-6 grid gap-3 3xl:grid-cols-2">
              {exercises.map((x) => (
                <li key={x.id}>
                  <Link
                    href={`/c/${classId}/x/${x.id}`}
                    className={cn(
                      'group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-lg)] border p-4 transition-[border-color,box-shadow] sm:p-5',
                      x.state === 'passed'
                        ? 'border-temper/40 bg-temper/6 hover:border-temper/70'
                        : 'border-line bg-surface hover:border-ember/50 hover:shadow-[var(--shadow-heat)]'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-full border',
                        x.state === 'passed'
                          ? 'border-temper/60 text-temper'
                          : x.state === 'tried'
                            ? 'border-ember/50 text-ember'
                            : 'border-line text-faint'
                      )}
                      aria-hidden="true"
                    >
                      {x.state === 'passed' ? (
                        <Check className="size-5" />
                      ) : x.state === 'tried' ? (
                        <PencilLine className="size-4" />
                      ) : (
                        <CircleDashed className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] text-muted">
                        {KIND_TEXT[x.kind]}
                        {x.origin === 'teacher' ? ', from your teacher' : ''}
                      </span>
                      <span className="block font-display text-[24px] font-extrabold leading-tight">
                        {x.title}
                      </span>
                    </span>
                    <Difficulty n={x.difficulty} />
                    <span className="sr-only">
                      {x.state === 'passed'
                        ? 'Passed'
                        : x.state === 'tried'
                          ? 'Tried'
                          : 'Not started'}
                    </span>
                    <ArrowRight
                      className="size-5 text-faint transition-transform group-hover:translate-x-1 group-hover:text-ember"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <nav
          aria-label="Other topics"
          className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2"
        >
          {prev ? (
            <Link
              href={`/c/${classId}/t/${prev.id}`}
              className="rounded-[var(--radius-lg)] border border-line p-4 hover:border-line-strong"
            >
              <span className="text-[13px] text-muted">Previous topic</span>
              <span className="mt-1 block font-bold">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/c/${classId}/t/${next.id}`}
              className="rounded-[var(--radius-lg)] border border-line p-4 text-right hover:border-line-strong"
            >
              <span className="text-[13px] text-muted">Next topic</span>
              <span className="mt-1 block font-bold">{next.title}</span>
            </Link>
          )}
        </nav>
        {isOwner && (
          <Notice tone="warn" className="mt-8">
            Preview mode: this is what your students see once the topic and its
            lecture are published.
          </Notice>
        )}
      </article>

      <aside aria-label="Tutor" className="min-w-0">
        <TutorDock
          courseId={classId}
          topicId={topic.id}
          questionsLeft={
            isOwner
              ? null
              : Math.max(
                  0,
                  course.tutor_daily_limit -
                    (await questionsToday(user.id, classId))
                )
          }
        />
      </aside>
    </div>
  );
}
