import type { Metadata } from 'next';
import { Download } from 'lucide-react';
import { RemoveStudentButton } from '@/components/teach/RemoveStudentButton';
import { LevelMark, LEVEL_TEXT } from '@/components/ui/panel';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { requireClassOwner } from '@/lib/teach/guard';
import { studentGrid } from '@/lib/teach/students';

export const metadata: Metadata = { title: 'Students' };
export const dynamic = 'force-dynamic';

function day(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      })
    : 'never';
}

export default async function StudentsPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const { supabase, course } = await requireClassOwner(classId);
  const g = await studentGrid(supabase, classId);
  if (g.error)
    return (
      <ErrorState>
        The class list didn&apos;t load. Refresh to try again.
      </ErrorState>
    );
  if (g.rows.length === 0)
    return (
      <EmptyState title="No students yet">
        Share the join code{' '}
        <span className="font-mono font-bold text-[#ffe6a6]">
          {course.join_code}
        </span>
        . Students appear here as soon as they join.
      </EmptyState>
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-[34px]">
          {g.rows.length} {g.rows.length === 1 ? 'student' : 'students'}
        </h2>
        <p className="text-[14px] text-muted">Practice levels, not grades.</p>
        <a
          href={`/api/teach/classes/${classId}/export`}
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] border border-line bg-raised px-4 text-[14px] font-bold hover:border-line-strong"
        >
          <Download className="size-4" aria-hidden="true" /> Export CSV
        </a>
      </div>
      <div
        className="flex flex-wrap gap-4 text-[13.5px] text-muted"
        aria-hidden="true"
      >
        {(['new', 'learning', 'got_it'] as const).map((l) => (
          <span key={l} className="inline-flex items-center gap-2">
            <LevelMark level={l} size="sm" /> {LEVEL_TEXT[l]}
          </span>
        ))}
      </div>
      <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-line">
        <table className="w-full border-collapse text-[14.5px]">
          <caption className="sr-only">
            Each student&apos;s level on each published topic
          </caption>
          <thead>
            <tr className="bg-surface text-left">
              <th
                scope="col"
                className="sticky left-0 z-10 min-w-48 bg-surface px-4 py-3 font-bold"
              >
                Student
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Got
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Checks
              </th>
              <th scope="col" className="whitespace-nowrap px-3 py-3 font-bold">
                Last active
              </th>
              {g.cols.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  className="min-w-10 px-1.5 py-3 align-bottom"
                >
                  <span
                    className="block max-h-40 whitespace-nowrap text-[12.5px] font-normal text-muted [writing-mode:vertical-rl] rotate-180"
                    title={`${c.lecture}: ${c.title}`}
                  >
                    {c.title}
                  </span>
                </th>
              ))}
              <th scope="col" className="px-3 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r) => (
              <tr
                key={r.userId}
                className="border-t border-line hover:bg-surface/60"
              >
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-bg px-4 py-2.5 text-left font-normal"
                >
                  <span className="font-bold">
                    {r.displayName ?? r.username}
                  </span>
                  {r.displayName && (
                    <span className="block text-[12.5px] text-muted">
                      @{r.username}
                    </span>
                  )}
                </th>
                <td className="px-3 py-2.5">
                  {r.got}/{g.cols.length}
                </td>
                <td className="px-3 py-2.5 text-muted">
                  {r.passed}/{r.checks}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                  {day(r.lastActive)}
                </td>
                {r.levels.map((l, i) => (
                  <td key={g.cols[i].id} className="px-1.5 py-2.5 text-center">
                    <LevelMark level={l} size="sm" />
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right">
                  <RemoveStudentButton
                    classId={classId}
                    userId={r.userId}
                    name={r.displayName ?? r.username}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
