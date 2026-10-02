import Link from 'next/link';
import { Code2 } from 'lucide-react';

export const metadata = { title: 'Sandbox · 4RGE' };

/** Placeholder until the real sandbox lands in R4 (doc 13). */
export default function SandboxPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="border-2 border-border bg-surface p-8 [box-shadow:var(--shadow-brutal)]">
        <Code2 className="h-10 w-10 text-cyan" aria-hidden />
        <h1 className="mt-4 text-2xl font-black uppercase tracking-wider">
          The sandbox is on its way
        </h1>
        <p className="mt-3 text-sm text-muted">
          Soon you&apos;ll write Dart and Flutter here and see a real phone
          preview with hot reload. Until then, keep going with your courses.
        </p>
        <Link
          href="/courses"
          className="mt-6 inline-flex h-11 items-center border-2 border-cyan bg-cyan px-5 font-mono text-xs font-bold uppercase tracking-widest text-black press-down [box-shadow:var(--shadow-brutal-white)]"
        >
          Browse courses
        </Link>
      </div>
    </div>
  );
}
