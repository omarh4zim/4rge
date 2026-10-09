import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Flag,
  MessageCircleQuestion,
  TriangleAlert,
  UserRoundX,
} from 'lucide-react';
import { Markdown } from '@/components/content/Markdown';
import {
  GeneratePulseButton,
  ResolveFlagButton,
} from '@/components/teach/PulseActions';
import { Panel } from '@/components/ui/panel';
import { EmptyState } from '@/components/ui/states';
import type { Pulse } from '@/lib/ai/schemas';
import { requireClassOwner } from '@/lib/teach/guard';
import { pulseData } from '@/lib/teach/pulse';

export const metadata: Metadata = { title: 'Class pulse' };
export const dynamic = 'force-dynamic';

function Stat({
  value,
  label,
  tone,
}: {
  value: string;
  label: string;
  tone?: 'ember' | 'temper';
}) {
  return (
    <div>
      <p
        className={`font-display text-[clamp(44px,5vw,64px)] font-extrabold leading-none ${tone === 'ember' ? 'text-ember-hot' : tone === 'temper' ? 'text-[#a9c1ff]' : ''}`}
      >
        {value}
      </p>
      <p className="mt-1 text-[14px] text-muted">{label}</p>
    </div>
  );
}

function ago(iso: string) {
  const h = Math.round(
    (Date.parse(iso) - Date.parse(new Date().toISOString())) / -3_600_000
  );
  return h < 1
    ? 'just now'
    : h < 24
      ? `${h} h ago`
      : `${Math.round(h / 24)} d ago`;
}

export default async function PulsePage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const { classId } = await params;
  const { supabase, course } = await requireClassOwner(classId);
  const d = await pulseData(supabase, classId);
  const report = d.report?.content as Pulse | undefined;

  if (d.students === 0)
    return (
      <EmptyState
        title="No students yet"
        action={
          <Link
            href={`/teach/${classId}/lectures`}
            className="font-bold text-ember-hot hover:underline"
          >
            Prepare your lectures
          </Link>
        }
      >
        Share the join code{' '}
        <span className="font-mono font-bold text-[#ffe6a6]">
          {course.join_code}
        </span>{' '}
        in class or on Canvas. Once students practise, this page shows what
        confuses them and who is falling behind.
      </EmptyState>
    );

  return (
    <div className="space-y-10">
      <section
        aria-label="This week"
        className="grid grid-cols-2 gap-6 sm:grid-cols-4"
      >
        <Stat
          value={`${d.active}/${d.students}`}
          label="students practised this week"
          tone="ember"
        />
        <Stat value={String(d.tries)} label="checks run" />
        <Stat
          value={d.tries ? `${Math.round((d.passes / d.tries) * 100)}%` : '–'}
          label="of checks passed"
          tone="temper"
        />
        <Stat value={String(d.questions.length)} label="tutor questions" />
      </section>

      <Panel tone="heat" className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[32px]">This week&apos;s pulse</h2>
          {d.report && (
            <span className="text-[13.5px] text-muted">
              written {ago(d.report.created_at)}
            </span>
          )}
          <span className="ml-auto">
            <GeneratePulseButton
              classId={classId}
              hasReport={Boolean(report)}
            />
          </span>
        </div>
        {report ? (
          <div className="mt-4 grid gap-8 lg:grid-cols-2">
            <div>
              <p className="text-[18px] font-bold">{report.headline}</p>
              <ol className="mt-4 space-y-4">
                {report.confusions.map((c, i) => (
                  <li key={i}>
                    <p className="font-bold">
                      {c.title}{' '}
                      <span className="font-normal text-muted">
                        ({c.students}{' '}
                        {c.students === 1 ? 'student' : 'students'})
                      </span>
                    </p>
                    <p className="text-[15px] text-muted">{c.detail}</p>
                    {c.slides && (
                      <p className="text-[13px] text-[#ffe6a6]">{c.slides}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="text-[14px] font-bold text-muted">
                A 10-minute recap for your next lecture
              </p>
              <Markdown className="mt-2 text-[15px]">{report.recap}</Markdown>
            </div>
          </div>
        ) : (
          <p className="mt-2 max-w-2xl text-[15px] text-muted">
            4RGE reads this week&apos;s failed checks and tutor questions (no
            names) and tells you what confused the class, with a short recap to
            open your next lecture.
          </p>
        )}
      </Panel>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="hardest-title">
          <h2
            id="hardest-title"
            className="flex items-center gap-2 text-[28px]"
          >
            <TriangleAlert className="size-5 text-ember" aria-hidden="true" />{' '}
            Hardest exercises
          </h2>
          {d.hardest.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">
              Nothing stands out yet this week.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {d.hardest.map((h) => (
                <li key={h.id}>
                  <Panel className="p-4">
                    <div className="flex items-baseline gap-3">
                      <p className="min-w-0 flex-1 font-bold">{h.title}</p>
                      <p className="text-[14px] text-[#ffc6a8]">
                        {Math.round(h.failRate * 100)}% of checks fail
                      </p>
                    </div>
                    <p className="text-[13.5px] text-muted">
                      {h.topic}
                      {h.lecture ? `, ${h.lecture}` : ''}. {h.students}{' '}
                      students, {h.tries} tries.
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full bg-ember"
                        style={{ width: `${Math.round(h.failRate * 100)}%` }}
                      />
                    </div>
                  </Panel>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="behind-title">
          <h2 id="behind-title" className="flex items-center gap-2 text-[28px]">
            <UserRoundX className="size-5 text-straw" aria-hidden="true" /> Not
            practising this week
          </h2>
          {d.behind.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">
              Everyone practised this week.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line rounded-[var(--radius-lg)] border border-line">
              {d.behind.map((s) => (
                <li
                  key={s.userId}
                  className="flex items-center gap-3 px-4 py-2.5 text-[15px]"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {s.displayName ? `${s.displayName} ` : ''}
                    <span className="text-muted">@{s.username}</span>
                  </span>
                  <span className="text-[13.5px] text-muted">
                    {s.got} topics got
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={`/teach/${classId}/students`}
            className="mt-3 inline-block text-[14px] font-bold text-ember-hot hover:underline"
          >
            See every student
          </Link>
        </section>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="questions-title">
          <h2
            id="questions-title"
            className="flex items-center gap-2 text-[28px]"
          >
            <MessageCircleQuestion
              className="size-5 text-tutor"
              aria-hidden="true"
            />{' '}
            What they asked the tutor
          </h2>
          {d.questions.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">
              No questions this week.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {d.questions.slice(0, 12).map((q) => (
                <li
                  key={q.id}
                  className="rounded-[var(--radius-md)] border border-tutor/25 bg-tutor/5 px-4 py-2.5"
                >
                  <p className="text-[15px]">{q.content}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {[
                      q.topic,
                      q.student ? `@${q.student}` : 'anonymous',
                      ago(q.at),
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="flags-title">
          <h2 id="flags-title" className="flex items-center gap-2 text-[28px]">
            <Flag className="size-5 text-danger" aria-hidden="true" /> Flags
            from students
          </h2>
          {d.flags.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">No open flags.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {d.flags.map((f) => (
                <li
                  key={f.id}
                  className="flex items-start gap-3 rounded-[var(--radius-md)] border border-line px-4 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px]">{f.note}</p>
                    <p className="text-[12.5px] text-muted">{f.topic}</p>
                  </div>
                  <ResolveFlagButton flagId={f.id} classId={classId} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
