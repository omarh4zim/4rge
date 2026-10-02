import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export const metadata: Metadata = {
  title: 'About | 4RGE',
  description:
    'About 4RGE — the zero-setup Flutter execution environment for mobile application programming.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#E8EAF0] flex flex-col">
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-xl w-full border-2 border-[#262B38] bg-[#12151C] [box-shadow:var(--shadow-brutal-cyan)] p-10">
          <Badge variant="cyan" size="md" className="mb-4">
            About
          </Badge>
          <h1 className="text-4xl font-black uppercase tracking-tighter mb-4">
            4RGE DEV
          </h1>
          <p className="text-[#8A92A6] text-base leading-relaxed mb-6">
            4RGE is a zero-setup Flutter execution environment built for{' '}
            <strong className="text-[#E8EAF0]">
              mobile development classes
            </strong>
            . Students write real Dart code, see it run in a live phone preview,
            and get graded automatically — all from a browser tab, on day one of
            class.
          </p>
          <p className="text-[#8A92A6] text-sm leading-relaxed mb-8">
            Built with Next.js, Supabase, Monaco Editor, and a custom Flutter
            web compilation pipeline. XP, streaks, and a leaderboard make the
            curriculum feel like a game without sacrificing rigor.
          </p>
          <Link href="/">
            <Button variant="secondary" size="md">
              ← Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
