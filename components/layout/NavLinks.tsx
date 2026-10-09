'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

/** Top-level links; the current one sits on a glowing ember rule. */
export function NavLinks({
  links,
}: {
  links: { href: string; label: string }[];
}) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(l.href + '/');
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative rounded-md px-3 py-2 text-[14.5px] font-bold transition-colors',
              active ? 'text-text' : 'text-muted hover:text-text'
            )}
          >
            {l.label}
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-ember shadow-[0_0_12px_rgb(255_106_43/0.9)]"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
