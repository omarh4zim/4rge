import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DemoChoice } from '@/components/demo/DemoChoice';
import { demoConfig, isDemoToken } from '@/lib/demo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'A preview of 4RGE',
  robots: { index: false, follow: false },
};

/** The private demo entrance: a greeting and one-click student or teacher view. */
export default async function DemoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!isDemoToken(token)) notFound();
  const guest = demoConfig()!.guest;
  return (
    <div className="w-full max-w-[640px]">
      <p className="text-[15px] font-bold text-ember-hot">A private preview</p>
      <h1 className="mt-2 text-[clamp(40px,6vw,60px)] leading-[0.95]">
        {guest ? `Hi ${guest},` : 'Welcome,'}
      </h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">
        4RGE turns your own CSC 311 lectures into a practice space and a tutor
        for every student in the class: short steps from your slides, exam-style
        questions, code that runs in the browser, and an AI tutor that only uses
        your material and never gives away the answer.
      </p>
      <p className="mt-3 text-[17px] leading-relaxed text-muted">
        Pick a side to try it. No sign-up needed.
      </p>
      <DemoChoice token={token} />
      <p className="mt-6 text-[14px] text-faint">
        Small tips point things out as you go, and you can turn them off. A
        button at the bottom left switches between the two sides at any time.
        Nothing here is shared with students.
      </p>
    </div>
  );
}
