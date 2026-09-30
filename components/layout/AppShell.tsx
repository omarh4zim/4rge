/**
 * 4RGE App Shell — Persistent Authenticated Top Bar Layout
 *
 * Refactored to Top Bar (like Boot.dev) to resolve sidebar overlapping issues.
 *
 * Layout:
 *   - Desktop (≥lg): Fixed top bar with Logo, Horizontal Nav, and Stats/Icons on the right.
 *   - Mobile (<lg): Fixed top bar with Logo, Stats/Icons, and a Hamburger menu opening a drawer.
 */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Trophy,
  User,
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
} from 'lucide-react';
import { useState } from 'react';
import { UserDropdown } from './UserDropdown';
import { Tooltip } from '@/components/ui/tooltip';

interface AppShellProps {
  children: React.ReactNode;
  xp: number;
  streak: number;
  username: string;
  avatarUrl: string;
  role: string;
}

const BASE_NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/courses', icon: BookOpen, label: 'Courses' },
  { href: '/sandbox', icon: Code2, label: 'Sandbox' },
  { href: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
  { href: '/profile', icon: User, label: 'Profile' },
] as const;

const TEACHER_NAV_ITEMS = [
  { href: '/teach', icon: GraduationCap, label: 'Teach' },
] as const;

// Rank system from 04-gamification.md
const RANK_TITLES = [
  'Seedling',
  'Sprout',
  'Widget Apprentice',
  'Layout Knight',
  'State Wizard',
  'Navigator',
  'App Architect',
  'Flutter Master',
] as const;

function computeRank(xp: number): { level: number; rank: string } {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const rankIndex = Math.min(
    Math.floor((level - 1) / 2),
    RANK_TITLES.length - 1
  );
  return { level, rank: RANK_TITLES[rankIndex] };
}

// Stub notifications and achievements
const STUB_NOTIFICATIONS = [
  { id: '1', text: 'Quest unlocked: Hello Flutter', read: false },
  { id: '2', text: '7-day streak milestone!', read: false },
];

const STUB_ACHIEVEMENTS = [
  {
    id: 'first_render',
    icon: '🎨',
    title: 'First Render',
    desc: 'Ran your first Flutter app',
  },
  {
    id: 'no_hints',
    icon: '🧠',
    title: 'No Hints Hero',
    desc: 'Passed a quest without hints',
  },
];

/* ─── Icon cluster ─────────────────────────────────────────────── */
function IconCluster({
  soundOn,
  setSoundOn,
}: {
  soundOn: boolean;
  setSoundOn: (v: boolean) => void;
}) {
  const [showAchievements, setShowAchievements] = useState(false);
  const [showBell, setShowBell] = useState(false);
  const unread = STUB_NOTIFICATIONS.filter((n) => !n.read).length;

  return (
    <div className="flex flex-row gap-1">
      {/* Sound toggle */}
      <Tooltip
        content={soundOn ? 'Mute sounds' : 'Enable sounds'}
        side="bottom"
      >
        <button
          id="btn-sound-toggle"
          onClick={() => setSoundOn(!soundOn)}
          aria-label={soundOn ? 'Mute sounds' : 'Enable sounds'}
          aria-pressed={soundOn}
          className="w-9 h-9 flex items-center justify-center border-2 border-[#262B38] bg-[#12151C] text-[#8A92A6] hover:text-[#00F0FF] hover:border-[#00F0FF] transition-colors press-down"
        >
          {soundOn ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
        </button>
      </Tooltip>

      {/* Achievements popover */}
      <div className="relative">
        <Tooltip content="Achievements" side="bottom">
          <button
            id="btn-achievements"
            onClick={() => {
              setShowAchievements(!showAchievements);
              setShowBell(false);
            }}
            aria-label="View achievements"
            aria-expanded={showAchievements}
            className="w-9 h-9 flex items-center justify-center border-2 border-[#262B38] bg-[#12151C] text-[#8A92A6] hover:text-[#FFC94D] hover:border-[#FFC94D] transition-colors press-down"
          >
            <Medal className="w-4 h-4" />
          </button>
        </Tooltip>
        <AnimatePresence>
          {showAchievements && (
            <motion.div
              id="achievements-popover"
              role="dialog"
              aria-label="Recent achievements"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 z-50 w-60 bg-[#0B0D12] border-2 border-[#262B38] [box-shadow:var(--shadow-brutal)]"
            >
              <div className="px-3 py-2 border-b-2 border-[#262B38] flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                  Achievements
                </span>
                <button
                  onClick={() => setShowAchievements(false)}
                  aria-label="Close"
                  className="text-[#8A92A6] hover:text-[#FF0055]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="p-2 space-y-1">
                {STUB_ACHIEVEMENTS.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start gap-2 px-2 py-2 border border-[#262B38] bg-[#12151C]"
                  >
                    <span className="text-base shrink-0">{a.icon}</span>
                    <div>
                      <p className="font-mono font-bold text-xs text-[#FFC94D] uppercase tracking-wider">
                        {a.title}
                      </p>
                      <p className="text-[10px] text-[#8A92A6]">{a.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Notification bell */}
      <div className="relative">
        <Tooltip content="Notifications" side="bottom">
          <button
            id="btn-notifications"
            onClick={() => {
              setShowBell(!showBell);
              setShowAchievements(false);
            }}
            aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
            aria-expanded={showBell}
            className="relative w-9 h-9 flex items-center justify-center border-2 border-[#262B38] bg-[#12151C] text-[#8A92A6] hover:text-[#00F0FF] hover:border-[#00F0FF] transition-colors press-down"
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center bg-[#FF0055] text-white font-mono font-black text-[8px] border border-[#0B0D12]">
                {unread}
              </span>
            )}
          </button>
        </Tooltip>
        <AnimatePresence>
          {showBell && (
            <motion.div
              id="notifications-popover"
              role="dialog"
              aria-label="Notifications"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 z-50 w-64 bg-[#0B0D12] border-2 border-[#262B38] [box-shadow:var(--shadow-brutal)]"
            >
              <div className="px-3 py-2 border-b-2 border-[#262B38] flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                  Notifications
                </span>
                <button
                  onClick={() => setShowBell(false)}
                  aria-label="Close"
                  className="text-[#8A92A6] hover:text-[#FF0055]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-[#262B38]">
                {STUB_NOTIFICATIONS.map((n) => (
                  <div
                    key={n.id}
                    className={`px-3 py-2.5 flex items-start gap-2 ${!n.read ? 'bg-[#12151C]' : ''}`}
                  >
                    {!n.read && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#00F0FF] shrink-0 mt-1.5"
                        aria-hidden
                      />
                    )}
                    <p className="text-xs text-[#E8EAF0] leading-snug">
                      {n.text}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─── Rank pill ────────────────────────────────────────────────── */
function RankPill({ xp, compact }: { xp: number; compact?: boolean }) {
  const { level, rank } = computeRank(xp);
  return (
    <div
      className={`flex items-center gap-1.5 border-2 border-[#FFC94D] bg-[#FFC94D]/10 px-2 py-1 h-9 [box-shadow:2px_2px_0_0_#FFC94D] shrink-0`}
    >
      <Star
        className="w-3 h-3 text-[#FFC94D] fill-current shrink-0"
        aria-hidden
      />
      {compact ? (
        <span className="font-mono font-black text-[10px] text-[#FFC94D] tracking-widest">
          Lv{level}
        </span>
      ) : (
        <span className="font-mono font-black text-[10px] text-[#FFC94D] tracking-widest uppercase whitespace-nowrap">
          {rank} · Lv{level}
        </span>
      )}
    </div>
  );
}

/* ─── AppShell ─────────────────────────────────────────────────── */
export function AppShell({
  children,
  xp,
  streak,
  username,
  avatarUrl,
  role,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false); // muted by default per spec

  const navItems =
    role === 'teacher'
      ? [...BASE_NAV_ITEMS, ...TEACHER_NAV_ITEMS]
      : BASE_NAV_ITEMS;

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12] text-[#E8EAF0] font-sans">
      {/* ── Top Navigation Bar ───────────────────────────────── */}
      <header className="fixed top-0 inset-x-0 z-40 h-16 flex items-center justify-between px-3 md:px-6 border-b-2 border-[#262B38] bg-[#0B0D12]">
        {/* Left: Logo + Desktop Nav */}
        <div className="flex items-center gap-6 h-full">
          <Link href="/dashboard" className="flex items-center gap-3 shrink-0">
            <span className="flex items-center justify-center w-9 h-9 bg-[#00F0FF] text-black font-black font-mono text-sm shadow-[2px_2px_0_0_#fff] border-2 border-transparent hover:shadow-[3px_3px_0_0_#fff] transition-all press-down">
              4R
            </span>
            <span className="hidden sm:block font-black text-base uppercase tracking-widest text-[#E8EAF0]">
              4RGE DEV
            </span>
          </Link>

          {/* Desktop Horizontal Nav */}
          <nav
            className="hidden lg:flex items-center h-full gap-1"
            aria-label="Main navigation"
          >
            {navItems.map(({ href, icon: Icon, label }) => {
              const active =
                pathname === href || pathname.startsWith(href + '/');
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'flex items-center gap-2 h-10 px-4 font-mono text-xs uppercase tracking-widest transition-colors border-2 rounded-none',
                    active
                      ? 'bg-[#1A1E28] border-[#00F0FF] text-[#00F0FF] [box-shadow:2px_2px_0_0_#00F0FF]'
                      : 'border-transparent text-[#8A92A6] hover:bg-[#1A1E28] hover:text-[#E8EAF0] hover:border-[#262B38]',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Stats, Icons, Avatar + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          <div className="hidden sm:flex">
            <RankPill xp={xp} compact={false} />
          </div>
          <div className="flex sm:hidden">
            <RankPill xp={xp} compact={true} />
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-2 py-1 h-9 border-2 border-[#262B38] bg-[#12151C]">
            <Zap
              className="w-3.5 h-3.5 text-[#00FF66] fill-current"
              aria-hidden
            />
            <span className="font-mono text-xs font-bold text-[#00FF66] tracking-widest uppercase">
              {xp.toLocaleString()}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-2 py-1 h-9 border-2 border-[#262B38] bg-[#12151C]">
            <Flame
              className="w-3.5 h-3.5 text-[#FF0055] fill-current"
              aria-hidden
            />
            <span className="font-mono text-xs font-bold text-[#FF0055] tracking-widest uppercase">
              {streak}
            </span>
          </div>

          <IconCluster soundOn={soundOn} setSoundOn={setSoundOn} />

          <UserDropdown avatarUrl={avatarUrl} handle={username} />

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden w-9 h-9 flex items-center justify-center border-2 border-[#262B38] text-[#8A92A6] hover:text-[#00F0FF] hover:border-[#00F0FF] transition-colors ml-1"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ── Mobile Nav Drawer ────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40 bg-black/70 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              key="drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-64 bg-[#0B0D12] border-r-2 border-[#262B38] flex flex-col lg:hidden"
            >
              <div className="flex items-center justify-between h-16 px-4 border-b-2 border-[#262B38]">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2"
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="flex items-center justify-center w-8 h-8 bg-[#00F0FF] text-black font-black font-mono text-xs border-2 border-transparent shadow-[2px_2px_0_0_#fff]">
                    4R
                  </span>
                  <span className="font-black text-sm uppercase tracking-widest">
                    4RGE DEV
                  </span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="w-8 h-8 flex items-center justify-center border-2 border-[#262B38] text-[#8A92A6] hover:text-[#FF0055] hover:border-[#FF0055] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav
                className="flex-1 py-4 flex flex-col gap-1 px-3"
                aria-label="Mobile navigation"
              >
                {navItems.map(({ href, icon: Icon, label }) => {
                  const active =
                    pathname === href || pathname.startsWith(href + '/');
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={[
                        'flex items-center gap-3 h-12 px-4 font-mono text-xs uppercase tracking-widest transition-colors border-2',
                        active
                          ? 'bg-[#1A1E28] border-[#00F0FF] text-[#00F0FF] [box-shadow:2px_2px_0_0_#00F0FF]'
                          : 'border-transparent text-[#8A92A6] hover:bg-[#1A1E28] hover:text-[#E8EAF0] hover:border-[#262B38]',
                      ].join(' ')}
                    >
                      <Icon className="w-5 h-5 shrink-0" aria-hidden />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Page Content ─────────────────────────────────────── */}
      <main className="flex-1 pt-16 min-h-screen">{children}</main>
    </div>
  );
}
