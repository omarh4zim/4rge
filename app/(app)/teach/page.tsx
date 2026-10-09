import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Teach' };

/**
 * Placeholder until R6 builds the Teach area. It still does its own server
 * check (doc 11: middleware is a convenience; every teach route re-checks).
 */
export default async function TeachPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/teach');

  const { data: profile } = await supabase
    .from('profiles')
    .select('account_type')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.account_type !== 'teacher') redirect('/classes');

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-bold tracking-tight text-text">Teach</h1>
      <section className="flex flex-col items-start gap-4 border border-cyan bg-surface p-6">
        <GraduationCap className="size-10 text-cyan" aria-hidden="true" />
        <h2 className="text-lg font-bold text-text">
          Course building is on its way
        </h2>
        <p className="text-sm text-muted">
          Soon you&apos;ll create private courses here, share a class code,
          build lessons and graded quests, and go live with your class. Until
          then, explore the student side to see what your students will get.
        </p>
        <Link
          href="/classes"
          className="border border-border px-4 py-3 text-[13px] font-bold text-text hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
        >
          Explore the student side
        </Link>
      </section>
    </div>
  );
}
