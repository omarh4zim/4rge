import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Users } from 'lucide-react';
import { CreateClassForm } from '@/components/teach/CreateClassForm';
import { Chip, Panel } from '@/components/ui/panel';
import { ErrorState } from '@/components/ui/states';
import { requireOnboardedUser } from '@/lib/auth/require-user';
import { myClasses } from '@/lib/student/queries';

export const metadata: Metadata = { title: 'Teaching' };
export const dynamic = 'force-dynamic';

export default async function TeachPage() {
  const { supabase, profile } = await requireOnboardedUser();
  if (profile.account_type !== 'teacher') redirect('/classes');
  const { classes, error } = await myClasses(supabase);
  const mine = classes.filter((c) => c.is_owner);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="text-[clamp(52px,8vw,88px)] leading-[0.9]">
        {mine.length === 0 ? 'Set up your first class' : 'Your classes'}
      </h1>
      {error ? (
        <ErrorState className="mt-10">
          Your classes didn&apos;t load. Refresh the page to try again.
        </ErrorState>
      ) : mine.length === 0 ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Panel className="p-6 sm:p-8">
            <CreateClassForm />
          </Panel>
          <div className="space-y-4 text-[15.5px] text-muted">
            <p>
              <span className="font-bold text-text">
                Then upload your lectures.
              </span>{' '}
              4RGE splits each one into topics, explains them in plain words,
              compiles your examples and drafts exercises in your style.
            </p>
            <p>
              <span className="font-bold text-text">
                Nothing goes live until you publish.
              </span>{' '}
              Students join with the class code and only see what you publish.
            </p>
          </div>
        </div>
      ) : (
        <>
          <ul className="mt-10 space-y-4">
            {mine.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/teach/${c.id}`}
                  className="group steel-grain flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[var(--radius-xl)] border border-line bg-surface p-6 shadow-[var(--shadow-bevel)] transition-[border-color,box-shadow] hover:border-ember/50 hover:shadow-[var(--shadow-heat)] sm:p-8"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] text-muted">
                      {[c.code_label, c.term].filter(Boolean).join(', ') ||
                        'Class'}
                    </p>
                    <h2 className="mt-1 text-[clamp(32px,4vw,44px)] leading-none">
                      {c.title}
                    </h2>
                  </div>
                  {c.status === 'archived' && <Chip>Archived</Chip>}
                  <span className="inline-flex items-center gap-2 text-[15px] text-muted">
                    <Users className="size-4" aria-hidden="true" />{' '}
                    {c.students ?? 0} students
                  </span>
                  <span className="text-[15px] text-muted">
                    {c.topics_published} topics live
                  </span>
                  <ArrowRight
                    className="size-5 text-faint transition-transform group-hover:translate-x-1 group-hover:text-ember"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
          <details className="group mt-10 max-w-xl">
            <summary className="cursor-pointer list-none text-[15px] font-bold text-ember-hot hover:underline">
              Create another class
            </summary>
            <Panel className="mt-4 p-6">
              <CreateClassForm />
            </Panel>
          </details>
        </>
      )}
    </div>
  );
}
