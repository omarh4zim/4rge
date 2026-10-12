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
      <p className="text-[15px] font-bold text-ember-hot">
        A side project, shared only with you
      </p>
      <h1 className="mt-2 text-[clamp(40px,6vw,60px)] leading-[0.95]">
        {guest ? `Hi ${guest},` : 'Welcome,'}
      </h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">
        It&apos;s Omar. This is 4RGE, a project I&apos;ve been building on my
        own because I think the idea is worth it. It is like Boot.dev, with one
        big difference: it is built from a teacher&apos;s own course. Their
        lectures become short practice steps, code runs right in the browser,
        and a tutor gives hints instead of answers.
      </p>
      <p className="mt-3 text-[17px] leading-relaxed text-muted">
        It works for any programming course, not only Flutter. To show you what
        it looks like, I used CSC 311.
      </p>
      <p className="mt-3 text-[17px] leading-relaxed text-muted">
        It is private. No student has seen it, and I will not share it or use
        your material without your permission. What I would value most is your
        honest opinion.
      </p>
      <DemoChoice token={token} />
      <p className="mt-6 text-[14px] text-faint">
        Short tips explain each screen, and you can turn them off. A button at
        the bottom left switches between the two sides. Any feedback helps,
        including &quot;this would not work&quot;.
      </p>
    </div>
  );
}
