import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export const metadata: Metadata = {
  title: 'Changelog | 4RGE',
  description: "What's new in 4RGE.",
};

const entries = [
  {
    version: 'v0.1.0-alpha',
    date: '2026-09-27',
    changes: [
      'Neo-brutalist design system (Phase UI-1): tokens, Button, Card, Input, Badge, Skeleton, Tooltip',
      'Persistent authenticated AppShell with sidebar navigation',
      'Full marketing landing page',
      'Curriculum map with quest nodes and SVG progress path',
      'Quest workspace prototype: Dart test runner + Flutter phone preview (replaced in the rebuild)',
      'Auth flow: GitHub / Google OAuth + email/password, onboarding handle picker',
      'Supabase XP & streak tracking, server-side grading pipeline',
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#E8EAF0]">
      <div className="max-w-2xl mx-auto px-6 py-16">
        <Badge variant="amber" size="md" className="mb-4">
          Changelog
        </Badge>
        <h1 className="text-4xl font-black uppercase tracking-tighter mb-12">
          What&apos;s New
        </h1>

        <div className="space-y-10">
          {entries.map((entry) => (
            <div
              key={entry.version}
              className="border-2 border-[#262B38] bg-[#12151C] [box-shadow:var(--shadow-brutal)]"
            >
              <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#262B38] bg-[#1A1E28]">
                <Badge variant="green" size="md">
                  {entry.version}
                </Badge>
                <span className="font-mono text-[10px] text-[#8A92A6] uppercase tracking-widest">
                  {entry.date}
                </span>
              </div>
              <ul className="px-5 py-4 space-y-2">
                {entry.changes.map((c) => (
                  <li
                    key={c}
                    className="flex items-start gap-3 text-sm text-[#8A92A6]"
                  >
                    <span className="text-[#00FF66] shrink-0 mt-0.5 font-mono">
                      +
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12">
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
