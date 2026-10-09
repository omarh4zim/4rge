import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { JoinClassForm } from '@/components/student/JoinClassForm';
import { TemperBar } from '@/components/student/TemperBar';
import { Panel } from '@/components/ui/panel';
import { ErrorState } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';
import { myClasses } from '@/lib/student/queries';

export const metadata: Metadata = { title: 'My classes' };
export const dynamic = 'force-dynamic';

export default async function ClassesPage() {
  const { supabase, profile } = await requireOnboardedUser();
  const { classes, error } = await myClasses(supabase);
  const joined = classes.filter((c) => !c.is_owner);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="text-[clamp(52px,8vw,88px)] leading-[0.9]">
        {joined.length === 0 ? `Welcome, ${profile.username}.` : 'My classes'}
      </h1>

      {error ? (
        <ErrorState className="mt-10">
          Your classes didn&apos;t load. Refresh the page to try again.
        </ErrorState>
      ) : joined.length === 0 ? (
        <Panel className="mt-10 max-w-xl p-6 sm:p-8">
          <h2 className="text-[32px]">Join your first class</h2>
          <p className="mt-2 text-[15.5px] text-muted">
            Type the code your teacher gave you. You&apos;ll see the class name
            before you join.
          </p>
          <div className="mt-6">
            <JoinClassForm />
          </div>
        </Panel>
      ) : (
        <>
          <ul className="mt-10 space-y-4">
            {joined.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/c/${c.id}`}
                  className="group steel-grain block rounded-[var(--radius-xl)] border border-line bg-surface p-6 shadow-[var(--shadow-bevel)] transition-[border-color,box-shadow] hover:border-ember/50 hover:shadow-[var(--shadow-heat)] sm:p-8"
                >
                  <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] text-muted">
                        {[c.code_label, c.term].filter(Boolean).join(', ') ||
                          'Class'}
                        {c.teacher_name ? ` with ${c.teacher_name}` : ''}
                      </p>
                      <h2 className="mt-1 text-[clamp(32px,4vw,44px)] leading-none">
                        {c.title}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-[var(--radius-md)] px-1 py-2 text-[15px] font-bold text-ember-hot">
                      Open
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <TemperBar
                      total={c.topics_published}
                      got={c.topics_got_it}
                      learning={c.topics_learning}
                      className="max-w-md flex-1 basis-60"
                    />
                    <p className="text-[14px] text-muted">
                      {c.topics_published === 0
                        ? 'No topics published yet'
                        : `${c.topics_got_it} of ${c.topics_published} topics got`}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-12 max-w-xl">
            <JoinClassForm compact />
          </div>
        </>
      )}
    </div>
  );
}
