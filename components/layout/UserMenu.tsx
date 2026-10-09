'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { LogOut, Settings } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

export function Avatar({
  url,
  name,
  className,
}: {
  url?: string | null;
  name: string;
  className?: string;
}) {
  const initials =
    name
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 2)
      .toUpperCase() || '··';
  return (
    <span
      className={cn(
        'relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-raised text-[13px] font-bold text-muted',
        className
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- avatars come from Supabase Storage / Google
        <img
          src={url}
          alt=""
          className="size-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        initials
      )}
    </span>
  );
}

/** Account menu: Settings and Sign out. Keyboard: Enter/Space opens, Escape closes. */
export function UserMenu({
  username,
  avatarUrl,
  role,
}: {
  username: string;
  avatarUrl: string;
  role: 'teacher' | 'student';
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function signOut() {
    await createClient().auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="relative" ref={box}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 hover:bg-raised"
      >
        <Avatar url={avatarUrl} name={username} />
        <span className="hidden text-[14px] font-bold text-text sm:inline">
          {username}
        </span>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-raised p-1.5 shadow-[var(--shadow-raised)]"
        >
          <p className="px-3 pb-2 pt-1.5 text-[13px] text-muted">
            Signed in as <span className="font-bold text-text">{username}</span>
            <br />
            {role === 'teacher' ? 'Teacher account' : 'Student account'}
          </p>
          <Link
            role="menuitem"
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-[14px] hover:bg-[#21304f] focus-visible:bg-[#21304f]"
          >
            <Settings className="size-4 text-muted" aria-hidden="true" />
            Settings
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-[14px] hover:bg-[#21304f] focus-visible:bg-[#21304f]"
          >
            <LogOut className="size-4 text-muted" aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
