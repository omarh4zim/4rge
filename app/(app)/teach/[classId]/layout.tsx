import Link from 'next/link';
import { Eye } from 'lucide-react';
import { ClassTabs } from '@/components/teach/ClassTabs';
import { CopyCode } from '@/components/teach/CopyCode';
import { Chip } from '@/components/ui/panel';
import { requireClassOwner } from '@/lib/teach/guard';

export default async function TeachClassLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const { course } = await requireClassOwner(classId);
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-line bg-surface/40">
        <div className="mx-auto w-full max-w-[1400px] px-4 pt-8 sm:px-8">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] text-muted">
                <Link href="/teach" className="hover:text-text">
                  Your classes
                </Link>
                {course.code_label || course.term
                  ? ` / ${[course.code_label, course.term].filter(Boolean).join(', ')}`
                  : ''}
              </p>
              <h1 className="mt-1 text-[clamp(40px,6vw,68px)] leading-[0.92]">
                {course.title}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3 pb-1">
              {course.status === 'archived' && <Chip>Archived</Chip>}
              <CopyCode
                code={course.join_code ?? ''}
                enabled={course.join_code_enabled}
              />
              <Link
                href={`/c/${classId}`}
                className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] px-3 text-[14px] font-bold text-muted hover:bg-raised hover:text-text"
              >
                <Eye className="size-4" aria-hidden="true" /> Student view
              </Link>
            </div>
          </div>
          <ClassTabs classId={classId} />
        </div>
      </div>
      <div className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 sm:px-8">
        {children}
      </div>
    </div>
  );
}
