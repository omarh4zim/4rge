import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Download, PlayCircle, Clock } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getItem } from '@/lib/items/load';
import { itemHref } from '@/lib/courses/load';
import { parseQuiz } from '@/lib/items/quiz';
import { ItemHeader } from '@/components/items/ItemHeader';
import { MarkReadButton } from '@/components/items/MarkReadButton';
import { QuizForm } from '@/components/items/QuizForm';
import { ItemWorkspace } from '@/components/items/ItemWorkspace';
import { Markdown } from '@/components/content/Markdown';
import { FormMessage } from '@/components/auth/AuthPanel';

type Props = { params: Promise<{ slug: string; itemId: string }> };

export const metadata: Metadata = { title: 'Course item · 4RGE' };

const dueFmt = new Intl.DateTimeFormat('en', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export default async function ItemPage({ params }: Props) {
  const { slug, itemId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const ctx = await getItem(slug, itemId, user.id);
  if (!ctx) notFound();
  const { course, item } = ctx;
  const member = course.enrolled || course.isOwner;
  const nextHref = ctx.nextId ? itemHref(course.slug, ctx.nextId) : null;

  const header = (
    <ItemHeader
      courseSlug={course.slug}
      courseTitle={course.title}
      moduleTitle={item.moduleTitle}
      kind={item.kind}
      title={item.title}
      xp={item.xp}
      completed={ctx.completed}
      prevId={ctx.prevId}
      nextId={ctx.nextId}
    />
  );

  if (item.kind === 'practice' || item.kind === 'quest') {
    const quest = item.quest;
    return (
      <>
        {header}
        <ItemWorkspace
          itemId={item.id}
          kind={item.kind}
          instructions={quest?.instructionsMd ?? item.bodyMd ?? ''}
          starterCode={item.starterCode ?? quest?.starterCode ?? ''}
          draftCode={ctx.draftCode}
          visibleChecks={quest?.visibleChecks ?? null}
          canSave={member}
        />
      </>
    );
  }

  return (
    <>
      {header}
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-black leading-tight sm:text-3xl">
            {item.title}
          </h1>
          {item.dueAt && (
            <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-amber">
              <Clock className="h-3.5 w-3.5" aria-hidden /> Due{' '}
              {dueFmt.format(new Date(item.dueAt))}
            </p>
          )}
        </div>
        {!member && (
          <FormMessage tone="info">
            You&apos;re previewing this course. Enroll from the course page to
            save progress and earn XP.
          </FormMessage>
        )}

        {item.kind === 'lesson' && (
          <>
            {item.bodyMd ? (
              <Markdown runnable>{item.bodyMd}</Markdown>
            ) : (
              <p className="text-sm text-muted">This lesson is empty.</p>
            )}
            {course.enrolled && !course.isOwner && (
              <MarkReadButton
                itemId={item.id}
                completed={ctx.completed}
                nextHref={nextHref}
              />
            )}
          </>
        )}

        {item.kind === 'material' && (
          <Material
            path={item.materialPath}
            body={item.bodyMd}
            title={item.title}
          />
        )}

        {item.kind === 'quiz' &&
          (() => {
            const quiz = parseQuiz(item.quiz);
            if (!quiz)
              return (
                <FormMessage>
                  This quiz isn&apos;t ready yet. Check back later.
                </FormMessage>
              );
            return course.enrolled && !course.isOwner ? (
              <QuizForm
                itemId={item.id}
                quiz={quiz}
                completed={ctx.completed}
                nextHref={nextHref}
              />
            ) : (
              <p className="text-sm text-muted">
                {quiz.questions.length} question
                {quiz.questions.length === 1 ? '' : 's'}. Enroll to take the
                quiz.
              </p>
            );
          })()}

        {item.kind === 'replay' && (
          <div className="flex flex-col items-center gap-3 border-2 border-dashed border-border p-8 text-center">
            <PlayCircle className="h-8 w-8 text-muted" aria-hidden />
            <p className="text-sm font-bold">
              Class replays arrive with Live Class
            </p>
            <p className="text-xs text-muted">
              You&apos;ll be able to step through the teacher&apos;s code here.
            </p>
          </div>
        )}
      </main>
    </>
  );
}

/** Lecture PDF via a short-lived signed URL (storage RLS: can_view_course). */
async function Material({
  path,
  body,
  title,
}: {
  path: string | null;
  body: string | null;
  title: string;
}) {
  if (!path)
    return (
      <p className="text-sm text-muted">
        No file attached to this material yet.
      </p>
    );
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from('course-materials')
    .createSignedUrl(path, 60 * 30);
  if (error || !data)
    return (
      <FormMessage>
        We couldn&apos;t open this file. Refresh the page to try again.
      </FormMessage>
    );
  return (
    <div className="space-y-4">
      {body && <Markdown runnable>{body}</Markdown>}
      <iframe
        src={data.signedUrl}
        title={`${title} (PDF)`}
        className="h-[75vh] w-full border-2 border-border bg-white"
      />
      <a
        href={data.signedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-11 items-center gap-2 border-2 border-border px-4 font-mono text-xs font-bold uppercase tracking-widest hover:border-cyan hover:text-cyan"
      >
        <Download className="h-4 w-4" aria-hidden /> Open the PDF
      </a>
    </div>
  );
}
