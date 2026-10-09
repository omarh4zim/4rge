'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowLeft, Eye, RefreshCw, Trash2 } from 'lucide-react';
import { deleteTopic, updateTopic } from '@/app/actions/teach';
import { useHiddenRunner } from '@/components/code-runner/useHiddenRunner';
import { PublishLectureButton } from '@/components/teach/LectureActions';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Chip } from '@/components/ui/panel';
import { EmptyState, Notice } from '@/components/ui/states';
import type { ExampleView } from '@/components/student/topic/ExampleCard';
import type { Bridge, QuickCheck, TopicSection } from '@/lib/student/queries';
import { cn } from '@/lib/utils';
import { ExampleReview } from './ExampleReview';
import { ExerciseReview, type ReviewExercise } from './ExerciseReview';
import { TopicContentEditor } from './TopicContentEditor';
import { TopicSidebar, type SidebarTopic } from './TopicSidebar';

export type ReviewTopic = {
  id: string;
  title: string;
  summary: string;
  status: 'draft' | 'published';
  genStatus: string;
  genError: string | null;
  sections: TopicSection[];
  checks: QuickCheck[];
  bridges: Bridge[];
  slideRange: [number | null, number | null];
  slides: { number: number; text: string }[];
  examples: ExampleView[];
  exercises: ReviewExercise[];
};

/**
 * The lecture review editor: topics on the left (Draft/Published, drag to
 * reorder), the selected topic as an editable page on the right. Nothing
 * reaches students until the topic and its lecture are published.
 */
export function ReviewEditor({
  classId,
  lecture,
  topics,
  selected,
}: {
  classId: string;
  lecture: {
    id: string;
    label: string;
    title: string;
    status: 'draft' | 'published';
    importStatus: string;
  };
  topics: SidebarTopic[];
  selected: ReviewTopic | null;
}) {
  const router = useRouter();
  const { runner, frame } = useHiddenRunner();
  const [title, setTitle] = useState(selected?.title ?? '');
  const [summary, setSummary] = useState(selected?.summary ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [pending, start] = useTransition();

  // Reset local fields when another topic is selected.
  const [seenId, setSeenId] = useState(selected?.id);
  if (seenId !== selected?.id) {
    setSeenId(selected?.id);
    setTitle(selected?.title ?? '');
    setSummary(selected?.summary ?? '');
    setMessage(null);
  }

  function saveHeader() {
    if (!selected) return;
    if (title === selected.title && summary === selected.summary) return;
    start(async () => {
      const r = await updateTopic({ topicId: selected.id, title, summary });
      setMessage(r.ok ? null : r.error);
      router.refresh();
    });
  }

  async function regenerate() {
    if (
      !selected ||
      !confirm(
        'Write this topic again from the slides? Your edits to it will be replaced.'
      )
    )
      return;
    setRegenerating(true);
    setMessage(null);
    const res = await fetch(`/api/teach/topics/${selected.id}/generate`, {
      method: 'POST',
    });
    const body = (await res.json().catch(() => null)) as {
      message?: string;
    } | null;
    setRegenerating(false);
    if (!res.ok) setMessage(body?.message ?? 'That did not work. Try again.');
    router.refresh();
  }

  const unverified =
    selected?.exercises.filter((x) => x.kind !== 'explain' && !x.verified)
      .length ?? 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      {frame}
      <aside className="min-w-0 lg:sticky lg:top-24 lg:h-fit">
        <Link
          href={`/teach/${classId}/lectures`}
          className="mb-4 inline-flex items-center gap-1.5 rounded-md text-[14px] text-muted hover:text-text"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> All lectures
        </Link>
        <p className="text-[14px] text-muted">{lecture.label}</p>
        <h2 className="text-[30px] leading-tight">{lecture.title}</h2>
        <div className="my-4 flex flex-wrap items-center gap-2">
          <Chip tone={lecture.status === 'published' ? 'temper' : 'straw'}>
            {lecture.status === 'published' ? 'Published' : 'Draft'}
          </Chip>
          <PublishLectureButton
            lectureId={lecture.id}
            published={lecture.status === 'published'}
          />
        </div>
        <TopicSidebar
          classId={classId}
          lectureId={lecture.id}
          topics={topics}
          selectedId={selected?.id ?? null}
        />
      </aside>

      <main className="min-w-0">
        {!selected ? (
          <EmptyState title="No topics yet">
            {lecture.importStatus === 'ready'
              ? 'Add a topic from the left.'
              : 'This lecture is still being imported. Go back to Lectures and continue the import.'}
          </EmptyState>
        ) : (
          <div className="space-y-10">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="radiogroup"
                  aria-label="Topic status"
                  className="inline-flex rounded-[var(--radius-md)] border border-line p-1"
                >
                  {(['draft', 'published'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={selected.status === s}
                      disabled={pending}
                      onClick={() =>
                        start(async () => {
                          const r = await updateTopic({
                            topicId: selected.id,
                            status: s,
                          });
                          setMessage(r.ok ? null : r.error);
                          router.refresh();
                        })
                      }
                      className={cn(
                        'rounded-[6px] px-3 py-1.5 text-[13.5px] font-bold',
                        selected.status === s
                          ? s === 'published'
                            ? 'bg-temper/20 text-[#cfdcff]'
                            : 'bg-straw/15 text-[#ffe6a6]'
                          : 'text-muted hover:text-text'
                      )}
                    >
                      {s === 'draft' ? 'Draft' : 'Published'}
                    </button>
                  ))}
                </div>
                {selected.slideRange[0] && (
                  <Chip>
                    Slides {selected.slideRange[0]}–{selected.slideRange[1]}
                  </Chip>
                )}
                <span className="ml-auto flex flex-wrap gap-1">
                  <Link
                    href={`/c/${classId}/t/${selected.id}`}
                    className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] px-3 text-[14px] font-bold text-muted hover:bg-raised hover:text-text"
                  >
                    <Eye className="size-4" aria-hidden="true" /> Preview
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={regenerate}
                    pending={regenerating}
                  >
                    {!regenerating && <RefreshCw aria-hidden="true" />} Write
                    again
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label="Delete topic"
                    onClick={() => {
                      if (
                        confirm(
                          `Delete “${selected.title}” and its examples and exercises?`
                        )
                      )
                        start(async () => {
                          const r = await deleteTopic(selected.id);
                          if (!r.ok) setMessage(r.error);
                          router.push(
                            `/teach/${classId}/lectures/${lecture.id}`
                          );
                          router.refresh();
                        });
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </span>
              </div>
              <label className="sr-only" htmlFor="topic-title">
                Topic title
              </label>
              <Input
                id="topic-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={saveHeader}
                className="h-auto border-transparent bg-transparent px-0 py-1 font-display text-[clamp(40px,5vw,60px)] font-extrabold leading-none shadow-none focus:border-line focus:bg-[#0a101d] focus:px-3"
              />
              <label className="sr-only" htmlFor="topic-summary">
                One-sentence summary
              </label>
              <Textarea
                id="topic-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                onBlur={saveHeader}
                rows={2}
                placeholder="One sentence students see on the topic card"
                className="min-h-0 text-[17px] text-muted"
              />
              {message && <Notice tone="error">{message}</Notice>}
              {selected.genStatus === 'failed' && (
                <Notice tone="error">
                  Writing this topic failed: {selected.genError}. Try “Write
                  again”.
                </Notice>
              )}
              {selected.genStatus !== 'failed' && selected.genError && (
                <Notice tone="warn" className="whitespace-pre-line">
                  {selected.genError}
                </Notice>
              )}
              {selected.bridges.length > 0 && (
                <p className="text-[14px] text-muted">
                  Builds on:{' '}
                  {selected.bridges
                    .map((b) => `${b.title} (${b.lecture_label})`)
                    .join('; ')}
                </p>
              )}
            </header>

            <TopicContentEditor
              key={selected.id}
              topicId={selected.id}
              sections={selected.sections}
              checks={selected.checks}
            />

            <section aria-labelledby="examples-edit" className="space-y-4">
              <h3 id="examples-edit" className="text-[30px]">
                Examples
              </h3>
              {selected.examples.length === 0 ? (
                <p className="text-[15px] text-muted">
                  No examples in this topic.
                </p>
              ) : (
                selected.examples.map((e) => (
                  <ExampleReview key={e.id} example={e} />
                ))
              )}
            </section>

            <section aria-labelledby="exercises-edit" className="space-y-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 id="exercises-edit" className="text-[30px]">
                  Practice
                </h3>
                {unverified > 0 && (
                  <span className="text-[14px] text-[#ffd0d2]">
                    {unverified} not verified yet: open each and press “Save and
                    verify”.
                  </span>
                )}
              </div>
              {selected.exercises.length === 0 ? (
                <p className="text-[15px] text-muted">
                  No exercises in this topic.
                </p>
              ) : (
                selected.exercises.map((x) => (
                  <ExerciseReview key={x.id} exercise={x} runner={runner} />
                ))
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
