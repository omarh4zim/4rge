'use client';

import { useState, useTransition } from 'react';
import { ArrowRight, GraduationCap, Presentation } from 'lucide-react';
import { enterDemo } from '@/app/actions/demo';
import { Notice } from '@/components/ui/states';
import type { DemoRole } from '@/lib/demo';
import { cn } from '@/lib/utils';

const SIDES: {
  role: DemoRole;
  title: string;
  body: string;
  action: string;
  Icon: typeof GraduationCap;
}[] = [
  {
    role: 'student',
    title: 'The student view',
    body: 'How a student would study a topic: short steps, a quick question after each part, examples to run, practice, and a tutor.',
    action: 'Look at the student side',
    Icon: GraduationCap,
  },
  {
    role: 'teacher',
    title: 'The teacher view',
    body: 'What a teacher would see: the lectures as topics, exercises checked by running them, and who is falling behind.',
    action: 'Look at the teacher side',
    Icon: Presentation,
  },
];

/** The two one-click doors into the demo accounts. */
export function DemoChoice({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [opening, setOpening] = useState<DemoRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {SIDES.map(({ role, title, body, action, Icon }) => (
          <button
            key={role}
            type="button"
            disabled={pending}
            onClick={() => {
              setError(null);
              setOpening(role);
              start(async () => {
                const r = await enterDemo(token, role);
                if (r?.error) setError(r.error);
              });
            }}
            className={cn(
              'group flex flex-col items-start gap-3 rounded-[var(--radius-lg)] border bg-surface p-5 text-left transition-[border-color,box-shadow] motion-reduce:transition-none',
              role === 'student'
                ? 'border-ember/40 hover:border-ember/80 hover:shadow-[var(--shadow-heat)]'
                : 'border-line hover:border-line-strong',
              pending && 'opacity-70'
            )}
          >
            <Icon
              className={cn(
                'size-7',
                role === 'student' ? 'text-ember' : 'text-temper'
              )}
              aria-hidden="true"
            />
            <span className="font-display text-[28px] font-extrabold leading-none">
              {title}
            </span>
            <span className="text-[15px] leading-relaxed text-muted">
              {body}
            </span>
            <span className="mt-auto inline-flex items-center gap-2 pt-2 text-[15px] font-bold text-text">
              {pending && opening === role ? 'Opening…' : action}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </span>
          </button>
        ))}
      </div>
      {error && (
        <Notice tone="error" className="mt-4">
          {error}
        </Notice>
      )}
    </div>
  );
}
