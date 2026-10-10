import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Check,
  CircleDashed,
  Link2,
  PencilLine,
} from 'lucide-react';
import { Markdown } from '@/components/content/Markdown';
import { AskAbout } from '@/components/student/topic/AskAbout';
import { ExampleCard } from '@/components/student/topic/ExampleCard';
import { FlagButton } from '@/components/student/topic/FlagButton';
import { MarkOpened } from '@/components/student/topic/MarkOpened';
import { PartBar } from '@/components/student/topic/PartBar';
import { QuickChecks } from '@/components/student/topic/QuickChecks';
import { ReadingProvider } from '@/components/student/topic/Reading';
import { SlideRefs } from '@/components/student/topic/SlideRefs';
import { TopicRail } from '@/components/student/topic/TopicRail';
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

/**
 * A lesson block with its margin: on wide lessons the slide links and the
 * "ask the tutor" button sit beside the text they belong to; on narrow
 * ones, under it.
 */
function WithMargin({
  children,
  margin,
}: {
  children: React.ReactNode;
  margin: React.ReactNode;
}) {
  return (
    <div className="grid gap-x-10 @4xl:grid-cols-[minmax(0,78ch)_minmax(224px,1fr)]">
      <div className="min-w-0">{children}</div>
      <div className="@4xl:pt-1.5">
        <div className="flex flex-wrap items-center gap-2 @4xl:sticky @4xl:top-36 @4xl:flex-col @4xl:items-start">
          {margin}
        </div>
      </div>
    </div>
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
    lectureTopics,
    position,
    slides,
    examples,
    exercises,
    prev,
    next,
    course,
    isOwner,
  } = data;

  const tutorProps = {
    courseId: classId,
    topicId: topic.id,
    questionsLeft: isOwner
      ? null
      : Math.max(
          0,
          course.tutor_daily_limit - (await questionsToday(user.id, classId))
        ),
  };
  const rail = (
    <TopicRail
      classId={classId}
      lectureLabel={lecture.label}
      lectureTitle={lecture.title}
      topics={lectureTopics}
      currentId={topic.id}
    />
  );

  return (
    <ReadingProvider>
      {!isOwner && <MarkOpened topicId={topic.id} />}
      <div className="mx-auto grid w-full max-w-[1920px] gap-x-10 px-4 sm:px-6 xl:grid-cols-[208px_minmax(0,1fr)_clamp(340px,25vw,480px)]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] self-start overflow-y-auto py-8 pr-1 xl:block">
          {rail}
        </aside>

        <article className="@container min-w-0 pb-24 pt-6">
          <header className="max-w-[78ch]">
            <p className="text-[14px] text-muted">
              <Link href={`/c/${classId}`} className="hover:text-text">
                {course.title}
              </Link>
              <span className="mx-2 text-faint" aria-hidden="true">
                /
              </span>
              {lecture.label}, topic {position} of {lectureTopics.length}
            </p>
            <h1 className="mt-4 text-[clamp(40px,5vw,68px)] leading-[0.92]">
              {topic.title}
            </h1>
            {topic.summary && (
              <p className="mt-4 text-[18px] leading-relaxed text-muted">
                {topic.summary}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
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
              {topic.bridges.map((b, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1 text-[13px]"
                  title={b.why}
                >
                  <Link2 className="size-3.5 text-straw" aria-hidden="true" />
                  Builds on {b.title}
                  <span className="text-faint">({b.lecture_label})</span>
                </span>
              ))}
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
          </header>

          <PartBar
            counts={{ examples: examples.length, practice: exercises.length }}
            prevHref={prev ? `/c/${classId}/t/${prev.id}` : null}
            nextHref={next ? `/c/${classId}/t/${next.id}` : null}
            topics={rail}
          />

          <section
            id="understand"
            data-part="understand"
            aria-label="Understand"
            className="scroll-mt-32 pt-10"
          >
            {topic.sections.length === 0 ? (
              <EmptyState title="Being prepared" className="max-w-[78ch]">
                The explanation for this topic isn&apos;t ready yet. Try the
                examples, or ask the tutor.
              </EmptyState>
            ) : (
              <div className="space-y-14">
                {topic.sections.map((s, i) => (
                  <div
                    key={i}
                    id={`section-${i + 1}`}
                    data-section={s.heading}
                    className="scroll-mt-36"
                  >
                    <WithMargin
                      margin={
                        <>
                          <SlideRefs
                            numbers={s.slides}
                            slides={slides}
                            lectureLabel={lecture.label}
                            className="mt-0 @4xl:flex-col @4xl:items-start"
                          />
                          <AskAbout heading={s.heading} />
                        </>
                      }
                    >
                      <h2 className="text-[32px] leading-none">{s.heading}</h2>
                      <Markdown className="mt-4 text-[17px]" runnable>
                        {s.body}
                      </Markdown>
                    </WithMargin>
                  </div>
                ))}
              </div>
            )}
            {topic.checks.length > 0 && (
              <div id="check-yourself" className="mt-16 scroll-mt-36">
                <WithMargin margin={null}>
                  <h2 className="text-[32px] leading-none">Check yourself</h2>
                  <p className="mt-2 text-[15px] text-muted">
                    Quick questions like the ones on the exam. Nothing is
                    recorded.
                  </p>
                  <div className="mt-5">
                    <QuickChecks checks={topic.checks} />
                  </div>
                </WithMargin>
              </div>
            )}
          </section>

          <section
            id="examples"
            data-part="examples"
            aria-labelledby="examples-title"
            className="scroll-mt-32 pt-20"
          >
            <h2 id="examples-title" className="text-[44px] leading-none">
              Examples
            </h2>
            <p className="mt-2 max-w-[78ch] text-[15.5px] text-muted">
              Guess what each one does, then run it. Change the code and run it
              again: nothing breaks.
            </p>
            {examples.length === 0 ? (
              <EmptyState
                title="No examples here"
                className="mt-6 max-w-[78ch]"
              >
                This topic has no code examples. Head to Practice, or ask the
                tutor for one.
              </EmptyState>
            ) : (
              <div className="mt-8 space-y-8">
                {examples.map((e) => (
                  <div
                    key={e.id}
                    id={`example-${e.id}`}
                    data-section={e.title}
                    className="scroll-mt-36"
                  >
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
            data-part="practice"
            aria-labelledby="practice-title"
            className="scroll-mt-32 pt-20"
          >
            <h2 id="practice-title" className="text-[44px] leading-none">
              Practice
            </h2>
            <p className="mt-2 max-w-[78ch] text-[15.5px] text-muted">
              {exercises.length > 0 &&
              exercises.every((x) => x.kind === 'explain')
                ? 'Put each idea in your own words. Answer them all to mark the topic as got.'
                : 'Easiest first. Each one is checked by running your code for real. Take them in any order; pass two to mark the topic as got.'}
            </p>
            {exercises.length === 0 ? (
              <EmptyState
                title="No exercises yet"
                className="mt-6 max-w-[78ch]"
              >
                Your teacher hasn&apos;t published exercises for this topic.
              </EmptyState>
            ) : (
              <ol className="mt-8 grid gap-3 @5xl:grid-cols-2">
                {exercises.map((x) => (
                  <li key={x.id}>
                    <Link
                      href={`/c/${classId}/x/${x.id}`}
                      className={cn(
                        'group flex h-full items-center gap-4 rounded-[var(--radius-lg)] border p-4 transition-[border-color,box-shadow] sm:p-5',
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
                        <span className="block font-display text-[23px] font-extrabold leading-tight">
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
                        className="size-5 shrink-0 text-faint transition-transform group-hover:translate-x-1 group-hover:text-ember motion-reduce:transition-none"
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
            className="mt-20 grid gap-3 border-t border-line pt-8 @3xl:grid-cols-[1fr_2fr]"
          >
            {prev ? (
              <Link
                href={`/c/${classId}/t/${prev.id}`}
                className="rounded-[var(--radius-lg)] border border-line p-5 hover:border-line-strong"
              >
                <span className="text-[13px] text-muted">Previous topic</span>
                <span className="mt-1 block font-bold">{prev.title}</span>
              </Link>
            ) : (
              <Link
                href={`/c/${classId}`}
                className="rounded-[var(--radius-lg)] border border-line p-5 hover:border-line-strong"
              >
                <span className="text-[13px] text-muted">Back to</span>
                <span className="mt-1 block font-bold">All lectures</span>
              </Link>
            )}
            {next ? (
              <Link
                href={`/c/${classId}/t/${next.id}`}
                className="group flex items-center gap-4 rounded-[var(--radius-lg)] border border-ember/40 bg-ember/6 p-5 hover:border-ember/70 hover:shadow-[var(--shadow-heat)]"
              >
                <span className="min-w-0 flex-1">
                  <span className="text-[13px] text-muted">Next topic</span>
                  <span className="mt-1 block font-display text-[26px] font-extrabold leading-tight">
                    {next.title}
                  </span>
                </span>
                <ArrowRight
                  className="size-6 shrink-0 text-ember transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <Link
                href={`/c/${classId}`}
                className="group flex items-center gap-4 rounded-[var(--radius-lg)] border border-temper/40 bg-temper/6 p-5 hover:border-temper/70"
              >
                <span className="min-w-0 flex-1">
                  <span className="text-[13px] text-muted">
                    End of {lecture.label}
                  </span>
                  <span className="mt-1 block font-display text-[26px] font-extrabold leading-tight">
                    Pick the next lecture
                  </span>
                </span>
                <ArrowRight
                  className="size-6 shrink-0 text-temper"
                  aria-hidden="true"
                />
              </Link>
            )}
          </nav>
          {isOwner && (
            <Notice tone="warn" className="mt-8 max-w-[78ch]">
              Preview mode: this is what your students see once the topic and
              its lecture are published.
            </Notice>
          )}
        </article>

        <aside
          aria-label="Tutor"
          className="sticky top-16 hidden h-[calc(100dvh-4rem)] self-start py-6 xl:block"
        >
          <TutorDock variant="column" {...tutorProps} />
        </aside>
      </div>
      <div className="xl:hidden">
        <TutorDock variant="sheet" {...tutorProps} />
      </div>
    </ReadingProvider>
  );
}
