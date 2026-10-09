import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, TriangleAlert } from 'lucide-react';
import { LectureUploader } from '@/components/teach/LectureUploader';
import { PackImport } from '@/components/teach/PackImport';
import {
  PublishLectureButton,
  ResumeImportButton,
} from '@/components/teach/LectureActions';
import { Chip, Panel } from '@/components/ui/panel';
import { EmptyState } from '@/components/ui/states';
import { aiEnabled } from '@/lib/ai';
import { requireClassOwner } from '@/lib/teach/guard';

export const metadata: Metadata = { title: 'Lectures' };
export const dynamic = 'force-dynamic';

const IMPORT_TEXT: Record<string, string> = {
  uploaded: 'Waiting to be read',
  extracting: 'Reading the slides',
  outlining: 'Splitting into topics',
  generating: 'Writing topics',
  ready: 'Ready to review',
  failed: 'Import stopped',
};

export default async function LecturesPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const { supabase } = await requireClassOwner(classId);
  const { data: lectures } = await supabase
    .from('lectures')
    .select(
      'id, position, label, title, status, import_status, import_error, slide_count, source_path, topics(id, gen_status, status, gen_error)'
    )
    .eq('course_id', classId)
    .order('position');

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_440px]">
      <section aria-labelledby="lectures-title" className="min-w-0">
        <h2 id="lectures-title" className="text-[34px]">
          Lectures
        </h2>
        {!lectures?.length ? (
          <EmptyState title="No lectures yet" className="mt-5">
            Upload your first lecture. You&apos;ll review everything before
            students see it.
          </EmptyState>
        ) : (
          <ol className="mt-5 space-y-3">
            {lectures.map((l) => {
              const topics = l.topics ?? [];
              const ready = topics.filter(
                (t) => t.gen_status === 'ready'
              ).length;
              const live = topics.filter(
                (t) => t.status === 'published'
              ).length;
              const problems = topics.filter((t) => t.gen_error).length;
              const busy = [
                'uploaded',
                'extracting',
                'outlining',
                'generating',
              ].includes(l.import_status);
              return (
                <li key={l.id}>
                  <Panel className="flex flex-wrap items-center gap-x-5 gap-y-3 p-5">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line font-display text-[22px] font-extrabold text-muted">
                      {/\d+/.exec(l.label ?? '')?.[0] ?? l.position}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] text-muted">
                          {l.label ?? `Lecture ${l.position}`}
                        </span>
                        <Chip
                          tone={l.status === 'published' ? 'temper' : 'straw'}
                        >
                          {l.status === 'published' ? 'Published' : 'Draft'}
                        </Chip>
                        <Chip
                          tone={
                            l.import_status === 'failed'
                              ? 'danger'
                              : busy
                                ? 'ember'
                                : 'steel'
                          }
                        >
                          {IMPORT_TEXT[l.import_status]}
                          {l.import_status === 'generating'
                            ? ` (${ready} of ${topics.length})`
                            : ''}
                        </Chip>
                      </div>
                      <h3 className="mt-1 text-[26px] leading-tight">
                        {l.title}
                      </h3>
                      <p className="mt-1 text-[13.5px] text-muted">
                        {l.slide_count ? `${l.slide_count} slides, ` : ''}
                        {topics.length} topics, {live} live
                        {problems > 0 && (
                          <span className="ml-2 inline-flex items-center gap-1 text-[#ffe6a6]">
                            <TriangleAlert
                              className="size-3.5"
                              aria-hidden="true"
                            />{' '}
                            {problems} need a look
                          </span>
                        )}
                      </p>
                      {l.import_status === 'failed' && l.import_error && (
                        <p className="mt-1 text-[13.5px] text-[#ffd0d2]">
                          {l.import_error}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {(busy ||
                        l.import_status === 'failed' ||
                        topics.some((t) => t.gen_status === 'failed')) &&
                        l.source_path && (
                          <ResumeImportButton
                            lectureId={l.id}
                            fileName={l.title}
                          />
                        )}
                      {ready > 0 && (
                        <PublishLectureButton
                          lectureId={l.id}
                          published={l.status === 'published'}
                        />
                      )}
                      <Link
                        href={`/teach/${classId}/lectures/${l.id}`}
                        className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] border border-line bg-raised px-4 text-[14px] font-bold hover:border-line-strong"
                      >
                        Review{' '}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </Panel>
                </li>
              );
            })}
          </ol>
        )}
      </section>
      <aside className="min-w-0">
        <LectureUploader classId={classId} aiReady={aiEnabled()} />
        <PackImport classId={classId} />
      </aside>
    </div>
  );
}
