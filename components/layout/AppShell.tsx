/**
 * 4RGE app shell (doc 05 §App shell): one top bar on every app page,
 * collapsing to a drawer under 1024 px.
 *   Left:  logo · Dashboard · Courses · Sandbox · Leaderboard · Teach (teachers)
 *   Right: Live now · sound · achievements · bell · rank/level · avatar menu
 * Signed-out visitors (public pages such as /courses, /u/[username]) get the
 * same bar with Log in / Sign up instead of the personal cluster.
 */

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Trophy,
  Zap,
  Flame,
  Menu,
  X,
  Volume2,
  VolumeX,
  Star,
  Bell,
  Medal,
  GraduationCap,
  Radio,
} from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { UserDropdown } from './UserDropdown';
import { Tooltip } from '@/components/ui/tooltip';
import { computeRank } from '@/lib/gamification/rank';
import { achievementFor } from '@/lib/gamification/achievements';
import type { ShellData } from '@/lib/shell';
import { markNotificationsRead } from '@/app/actions/notifications';

const BASE_NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/courses', icon: BookOpen, label: 'Courses' },
  { href: '/sandbox', icon: Code2, label: 'Sandbox' },
  { href: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
] as const;

const TEACHER_NAV_ITEMS = [
  { href: '/teach', icon: GraduationCap, label: 'Teach' },
] as const;

const ICON_BUTTON =
  'relative w-9 h-9 flex items-center justify-center border-2 border-border bg-surface text-muted transition-colors press-down focus-visible:outline-2 focus-visible:outline-cyan focus-visible:outline-offset-2';

/* ─── Popover (achievements / notifications) ──────────────────── */
function Popover({
  id,
  label,
  open,
  onClose,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id={id}
          role="dialog"
          aria-label={label}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: 8 }}
          transition={{ duration: 0.15 }}
          className="absolute right-0 mt-2 z-50 w-72 max-w-[calc(100vw-1.5rem)] bg-bg border-2 border-border [box-shadow:var(--shadow-brutal)]"
        >
          <div className="px-3 py-2 border-b-2 border-border flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
              {label}
            </span>
            <button
              onClick={onClose}
              aria-label={`Close ${label.toLowerCase()}`}
              className="w-8 h-8 -mr-2 flex items-center justify-center text-muted hover:text-magenta"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─── Icon cluster ─────────────────────────────────────────────── */
function IconCluster({ shell }: { shell: ShellData }) {
  const router = useRouter();
  const [soundOn, setSoundOn] = useState(false); // muted by default (doc 04)
  const [open, setOpen] = useState<'achievements' | 'bell' | null>(null);
  const [readLocally, setReadLocally] = useState(false);
  const [, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  const unread = readLocally
    ? 0
    : shell.notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  function toggleBell() {
    const next = open === 'bell' ? null : 'bell';
    setOpen(next);
    if (next && unread > 0) {
      setReadLocally(true);
      startTransition(async () => {
        await markNotificationsRead();
        router.refresh();
      });
    }
  }

  return (
    <div ref={ref} className="flex flex-row gap-1">
      <Tooltip
        content={soundOn ? 'Mute sounds' : 'Turn sounds on'}
        side="bottom"
      >
        <button
          id="btn-sound-toggle"
          onClick={() => setSoundOn(!soundOn)}
          aria-label={soundOn ? 'Mute sounds' : 'Turn sounds on'}
          aria-pressed={soundOn}
          className={`${ICON_BUTTON} hidden sm:flex hover:text-cyan hover:border-cyan`}
        >
          {soundOn ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
        </button>
      </Tooltip>

      <div className="relative">
        <Tooltip
          content={open === 'achievements' ? null : 'Achievements'}
          side="bottom"
        >
          <button
            id="btn-achievements"
            onClick={() =>
              setOpen(open === 'achievements' ? null : 'achievements')
            }
            aria-label="Achievements"
            aria-expanded={open === 'achievements'}
            aria-controls="achievements-popover"
            className={`${ICON_BUTTON} hover:text-amber hover:border-amber`}
          >
            <Medal className="w-4 h-4" />
          </button>
        </Tooltip>
        <Popover
          id="achievements-popover"
          label="Achievements"
          open={open === 'achievements'}
          onClose={() => setOpen(null)}
        >
          {shell.achievements.length === 0 ? (
            <p className="px-3 py-4 text-xs text-muted">
              No badges yet. Finish a lesson or quest to earn your first.
            </p>
          ) : (
            <ul className="p-2 space-y-1">
              {shell.achievements.map(({ id }) => {
                const a = achievementFor(id);
                return (
                  <li
                    key={id}
                    className="flex items-start gap-2 px-2 py-2 border border-border bg-surface"
                  >
                    <span className="text-base shrink-0" aria-hidden>
                      {a.icon}
                    </span>
                    <div>
                      <p className="font-mono font-bold text-xs text-amber uppercase tracking-wider">
                        {a.title}
                      </p>
                      <p className="text-[11px] text-muted">{a.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link
            href={`/u/${encodeURIComponent(shell.username)}`}
            onClick={() => setOpen(null)}
            className="block px-3 py-2 border-t-2 border-border font-mono text-[10px] uppercase tracking-widest text-cyan hover:bg-elevated"
          >
            See all on your profile
          </Link>
        </Popover>
      </div>

      <div className="relative">
        <Tooltip
          content={open === 'bell' ? null : 'Notifications'}
          side="bottom"
        >
          <button
            id="btn-notifications"
            onClick={toggleBell}
            aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
            aria-expanded={open === 'bell'}
            aria-controls="notifications-popover"
            className={`${ICON_BUTTON} hover:text-cyan hover:border-cyan`}
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-0.5 flex items-center justify-center bg-magenta text-white font-mono font-black text-[9px] border border-bg">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
        </Tooltip>
        <Popover
          id="notifications-popover"
          label="Notifications"
          open={open === 'bell'}
          onClose={() => setOpen(null)}
        >
          {shell.notifications.length === 0 ? (
            <p className="px-3 py-4 text-xs text-muted">
              You&apos;re all caught up. Announcements, due dates and live
              classes show up here.
            </p>
          ) : (
            <ul className="divide-y divide-border max-h-80 overflow-y-auto">
              {shell.notifications.map((n) => {
                const body = (
                  <>
                    {n.unread && !readLocally && (
                      <span
                        className="w-1.5 h-1.5 bg-cyan shrink-0 mt-1.5"
                        aria-label="Unread"
                      />
                    )}
                    <span className="text-xs text-text leading-snug">
                      {n.text}
                    </span>
                  </>
                );
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link
                        href={n.href}
                        onClick={() => setOpen(null)}
                        className="px-3 py-2.5 flex items-start gap-2 hover:bg-elevated"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="px-3 py-2.5 flex items-start gap-2">
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Popover>
      </div>
    </div>
  );
}

/* ─── Rank pill ────────────────────────────────────────────────── */
function RankPill({ xp }: { xp: number }) {
  const { level, rank } = computeRank(xp);
  return (
    <div
      className="flex items-center gap-1.5 border-2 border-amber bg-amber/10 px-2 h-9 [box-shadow:2px_2px_0_0_var(--color-amber)] shrink-0"
      aria-label={`${rank}, level ${level}`}
    >
      <Star className="w-3 h-3 text-amber fill-current shrink-0" aria-hidden />
      <span className="font-mono font-black text-[10px] text-amber tracking-widest uppercase whitespace-nowrap">
        <span className="hidden sm:inline">{rank} · </span>Lv{level}
      </span>
    </div>
  );
}

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/dashboard"
      onClick={onClick}
      className="flex items-center gap-3 shrink-0"
    >
      <span className="flex items-center justify-center w-9 h-9 bg-cyan text-black font-black font-mono text-sm shadow-[2px_2px_0_0_#fff] border-2 border-transparent press-down">
        4R
      </span>
      <span className="hidden sm:block font-black text-base uppercase tracking-widest text-text">
        4RGE
      </span>
    </Link>
  );
}

/* ─── AppShell ─────────────────────────────────────────────────── */
export function AppShell({
  children,
  shell,
}: {
  children: React.ReactNode;
  /** null = signed-out visitor on a public page. */
  shell: ShellData | null;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Signed-out visitors only get the public catalog in the nav.
  const navItems = !shell
    ? BASE_NAV_ITEMS.filter((i) => i.href === '/courses')
    : shell.role === 'teacher'
      ? [...BASE_NAV_ITEMS, ...TEACHER_NAV_ITEMS]
      : BASE_NAV_ITEMS;

  const renderLink = (
    { href, icon: Icon, label }: (typeof navItems)[number],
    mobile: boolean
  ) => {
    const active = pathname === href || pathname.startsWith(href + '/');
    return (
      <Link
        key={href}
        href={href}
        onClick={mobile ? () => setMobileOpen(false) : undefined}
        aria-current={active ? 'page' : undefined}
        className={[
          mobile
            ? 'flex items-center gap-3 h-12 px-4'
            : 'flex items-center gap-2 h-10 px-4',
          'font-mono text-xs uppercase tracking-widest transition-colors border-2',
          active
            ? 'bg-elevated border-cyan text-cyan [box-shadow:2px_2px_0_0_var(--color-cyan)]'
            : 'border-transparent text-muted hover:bg-elevated hover:text-text hover:border-border',
        ].join(' ')}
      >
        <Icon
          className={mobile ? 'w-5 h-5 shrink-0' : 'w-4 h-4 shrink-0'}
          aria-hidden
        />
        {label}
      </Link>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-bg text-text font-sans">
      <header className="fixed top-0 inset-x-0 z-40 h-16 flex items-center justify-between gap-2 px-3 md:px-6 border-b-2 border-border bg-bg">
        <div className="flex items-center gap-6 h-full min-w-0">
          <Logo />
          <nav
            className="hidden lg:flex items-center h-full gap-1"
            aria-label="Main navigation"
          >
            {navItems.map((item) => renderLink(item, false))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 md:gap-3 shrink-0">
          {shell ? (
            <>
              {shell.live && (
                <Link
                  href={`/courses/${encodeURIComponent(shell.live.courseSlug)}`}
                  className="hidden md:flex items-center gap-1.5 h-9 px-2 border-2 border-magenta text-magenta font-mono text-[10px] font-black uppercase tracking-widest hover:bg-magenta/10"
                  title={`${shell.live.courseTitle} is live`}
                >
                  <Radio
                    className="w-3.5 h-3.5 motion-safe:animate-pulse"
                    aria-hidden
                  />
                  Live now
                </Link>
              )}
              <RankPill xp={shell.xp} />
              <div
                className="hidden md:flex items-center gap-1.5 px-2 h-9 border-2 border-border bg-surface"
                aria-label={`${shell.xp} XP`}
              >
                <Zap
                  className="w-3.5 h-3.5 text-green fill-current"
                  aria-hidden
                />
                <span className="font-mono text-xs font-bold text-green tracking-widest">
                  {shell.xp.toLocaleString()}
                </span>
              </div>
              <div
                className="hidden md:flex items-center gap-1.5 px-2 h-9 border-2 border-border bg-surface"
                aria-label={`${shell.streak}-day streak`}
              >
                <Flame
                  className="w-3.5 h-3.5 text-magenta fill-current"
                  aria-hidden
                />
                <span className="font-mono text-xs font-bold text-magenta tracking-widest">
                  {shell.streak}
                </span>
              </div>
              <IconCluster shell={shell} />
              <UserDropdown
                avatarUrl={shell.avatarUrl}
                handle={shell.username}
              />
            </>
          ) : (
            <>
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className="h-9 px-3 flex items-center border-2 border-border font-mono text-xs uppercase tracking-widest text-text hover:border-cyan hover:text-cyan"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="h-9 px-3 flex items-center border-2 border-cyan bg-cyan text-black font-mono text-xs font-bold uppercase tracking-widest press-down [box-shadow:2px_2px_0_0_#fff]"
              >
                Sign up
              </Link>
            </>
          )}

          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            className="lg:hidden w-9 h-9 flex items-center justify-center border-2 border-border text-muted hover:text-cyan hover:border-cyan transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40 bg-black/70 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              key="drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={reduce ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] bg-bg border-r-2 border-border flex flex-col lg:hidden"
              onKeyDown={(e) => e.key === 'Escape' && setMobileOpen(false)}
            >
              <div className="flex items-center justify-between h-16 px-4 border-b-2 border-border">
                <Logo onClick={() => setMobileOpen(false)} />
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  autoFocus
                  className="w-9 h-9 flex items-center justify-center border-2 border-border text-muted hover:text-magenta hover:border-magenta transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav
                className="flex-1 py-4 flex flex-col gap-1 px-3"
                aria-label="Mobile navigation"
              >
                {navItems.map((item) => renderLink(item, true))}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="flex-1 pt-16 min-h-screen">{children}</main>
    </div>
  );
}
