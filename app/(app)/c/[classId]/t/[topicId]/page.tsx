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
import {
  LessonPlayer,
  type StepMeta,
} from '@/components/student/topic/LessonPlayer';
import { MarkOpened } from '@/components/student/topic/MarkOpened';
import { CheckCard } from '@/components/student/topic/QuickChecks';
import { ReadingProvider } from '@/components/student/topic/Reading';
import { SlideRefs } from '@/components/student/topic/SlideRefs';
import { Chip, LevelMark, LEVEL_TEXT } from '@/components/ui/panel';
import { EmptyState, ErrorState, Notice } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';
import { KIND_TEXT } from '@/lib/student/labels';
import { topicRoom } from '@/lib/student/queries';
import { planSteps, stepLabel } from '@/lib/student/steps';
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

/** The heading a step's focus moves to when the student arrives on it. */
function StepHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2
      tabIndex={-1}
      data-step-heading=""
      className="text-[clamp(28px,3.2vw,36px)] leading-none outline-none"
    >
      {children}
    </h2>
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
    next,
    course,
    isOwner,
  } = data;

  const plan = planSteps({
    sections: topic.sections,
    checks: topic.checks,
    examples,
  });
  const words = topic.sections.reduce(
    (n, s) => n + s.body.split(/\s+/).length,
    0
  );
  // Reading at about 130 words a minute, plus time to answer and to run.
  const minutes = Math.max(
    5,
    Math.round(words / 130 + topic.checks.length * 0.5 + examples.length * 2)
  );
  let questionNo = 0;

  const panels = plan.map((step) => {
    switch (step.kind) {
      case 'start':
        return (
          <div className="max-w-[78ch]">
            <StepHeading>Before you start</StepHeading>
            {topic.summary && (
              <p className="mt-4 text-[18px] leading-relaxed">
                {topic.summary}
              </p>
            )}
            {topic.words.length > 0 && (
              <div className="mt-8">
                <h3 className="text-[22px]">Words you&apos;ll see</h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  {topic.words.map((w) => (
                    <div
                      key={w.term}
                      className="rounded-[var(--radius-md)] border border-line bg-surface p-4"
                    >
                      <dt className="font-mono text-[15px] font-bold text-[#ffe6a6]">
                        {w.term}
                      </dt>
                      <dd className="mt-1 text-[15px] leading-relaxed text-muted">
                        {w.meaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <div className="mt-8">
              <h3 className="text-[22px]">In this topic</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[16px] marker:text-ember">
                <li>
                  {topic.sections.length} short{' '}
                  {topic.sections.length === 1 ? 'reading' : 'readings'}, one
                  idea each
                </li>
                {topic.checks.length > 0 && (
                  <li>
                    {topic.checks.length} quick{' '}
                    {topic.checks.length === 1 ? 'question' : 'questions'},
                    answered as you go (nothing is recorded)
                  </li>
                )}
                {examples.length > 0 && (
                  <li>
                    {examples.length}{' '}
                    {examples.length === 1 ? 'example' : 'examples'} to predict
                    and run
                  </li>
                )}
                {exercises.length > 0 && (
                  <li>
                    {exercises.length}{' '}
                    {exercises.length === 1 ? 'exercise' : 'exercises'} at the
                    end
                  </li>
                )}
              </ul>
              <p className="mt-3 text-[14.5px] text-muted">
                About {minutes} minutes before the exercises. Go at your own
                pace; you can jump to any step.
              </p>
            </div>
            {topic.bridges.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <span className="text-[14px] text-muted">Builds on</span>
                {topic.bridges.map((b, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1 text-[13px]"
                    title={b.why}
                  >
                    <Link2 className="size-3.5 text-straw" aria-hidden="true" />
                    {b.title}
                    <span className="text-faint">({b.lecture_label})</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      case 'section': {
        const s = topic.sections[step.section];
        return (
          <div className="max-w-[78ch]">
            <StepHeading>{s.heading}</StepHeading>
            <Markdown className="mt-5 text-[17px]" runnable>
              {s.body}
            </Markdown>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <SlideRefs
                numbers={s.slides}
                slides={slides}
                lectureLabel={lecture.label}
                className="mt-0"
              />
              <AskAbout heading={s.heading} />
            </div>
            {step.checks.length > 0 && (
              <div className="mt-10 space-y-4">
                <h3 className="text-[22px]">Check yourself</h3>
                {step.checks.map((k) => (
                  <CheckCard
                    key={k}
                    check={topic.checks[k]}
                    label={`Question ${++questionNo} of ${topic.checks.length}`}
                  />
                ))}
              </div>
            )}
          </div>
        );
      }
      case 'example':
        return (
          <ExampleCard
            example={examples[step.example]}
            slides={slides}
            lectureLabel={lecture.label}
            asStep
          />
        );
      case 'quiz':
        return (
          <div className="max-w-[78ch] space-y-4">
            <StepHeading>Check yourself</StepHeading>
            <p className="text-[15.5px] text-muted">
              Quick questions like the ones on the exam. Answer from memory
              first. Nothing is recorded.
            </p>
            {step.checks.map((k) => (
              <CheckCard
                key={k}
                check={topic.checks[k]}
                label={`Question ${++questionNo} of ${topic.checks.length}`}
              />
            ))}
          </div>
        );
      case 'practice':
        return (
          <div>
            <StepHeading>Practice</StepHeading>
            <p className="mt-3 max-w-[78ch] text-[15.5px] text-muted">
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
              <ol className="mt-6 grid gap-3 @5xl:grid-cols-2">
                {exercises.map((x) => (
                  <li key={x.id}>
                    <Link
                      href={`/c/${classId}/x/${x.id}`}
                      className={cn(
                        'group flex h-full items-center gap-4 rounded-[var(--radius-lg)] border p-4 transition-[border-color,box-shadow] motion-reduce:transition-none sm:p-5',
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
            <div className="mt-10 rounded-[var(--radius-lg)] border border-line p-5">
              <p className="text-[13px] text-muted">
                {next ? 'When you are ready' : `End of ${lecture.label}`}
              </p>
              <Link
                href={next ? `/c/${classId}/t/${next.id}` : `/c/${classId}`}
                className="group mt-1 flex items-center gap-3 font-display text-[26px] font-extrabold leading-tight hover:text-ember-hot"
              >
                {next ? `Next topic: ${next.title}` : 'Pick the next lecture'}
                <ArrowRight
                  className="size-6 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </div>
            {isOwner && (
              <Notice tone="warn" className="mt-8 max-w-[78ch]">
                Preview mode: this is what your students see once the topic and
                its lecture are published.
              </Notice>
            )}
          </div>
        );
    }
  });

  const steps: StepMeta[] = plan.map((step) => ({
    kind: step.kind,
    label: stepLabel(step),
    focus:
      step.kind === 'section'
        ? step.title
        : step.kind === 'example'
          ? `Example: ${step.title}`
          : null,
  }));

  const header = (
    <header>
      <p className="text-[14px] text-muted">
        <Link href={`/c/${classId}`} className="hover:text-text">
          {course.title}
        </Link>
        <span className="mx-2 text-faint" aria-hidden="true">
          /
        </span>
        {lecture.label}, topic {position} of {lectureTopics.length}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-[clamp(26px,2.4vw,34px)] leading-none">
          {topic.title}
        </h1>
        <span className="inline-flex items-center gap-2">
          <LevelMark level={topic.level} size="sm" />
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
        </span>
        {!isOwner && (
          <span className="ml-auto">
            <FlagButton classId={classId} topicId={topic.id} userId={user.id} />
          </span>
        )}
      </div>
    </header>
  );

  return (
    <ReadingProvider>
      {!isOwner && <MarkOpened topicId={topic.id} />}
      <LessonPlayer
        topicId={topic.id}
        topicTitle={topic.title}
        steps={steps}
        panels={panels}
        header={header}
        rail={{
          classId,
          lectureLabel: lecture.label,
          lectureTitle: lecture.title,
          topics: lectureTopics,
        }}
        tutor={{
          courseId: classId,
          topicId: topic.id,
          questionsLeft: isOwner
            ? null
            : Math.max(
                0,
                course.tutor_daily_limit -
                  (await questionsToday(user.id, classId))
              ),
        }}
        nextTopic={
          next
            ? {
                href: `/c/${classId}/t/${next.id}`,
                title: `Next topic: ${next.title}`,
              }
            : { href: `/c/${classId}`, title: 'All lectures' }
        }
      />
    </ReadingProvider>
  );
}
