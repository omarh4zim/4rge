'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  ['', 'Pulse'],
  ['/lectures', 'Lectures'],
  ['/students', 'Students'],
  ['/exams', 'Exam prep'],
  ['/settings', 'Settings'],
] as const;

export function ClassTabs({ classId }: { classId: string }) {
  const path = usePathname();
  const base = `/teach/${classId}`;
  return (
    <nav aria-label="Class" className="-mb-px mt-6 flex gap-1 overflow-x-auto">
      {TABS.map(([suffix, label]) => {
        const href = base + suffix;
        const active = suffix === '' ? path === base : path.startsWith(href);
        return (
          <Link
            key={label}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative whitespace-nowrap rounded-t-md px-3.5 py-3 text-[15px] font-bold transition-colors',
              active ? 'text-text' : 'text-muted hover:text-text'
            )}
          >
            {label}
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-ember shadow-[0_0_12px_rgb(255_106_43/0.9)]"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
