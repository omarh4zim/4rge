/**
 * Dashboard — /dashboard
 *
 * Prerequisites (guaranteed by middleware):
 *   - User is onboarded, so has a username (doc 11 gates)
 *
 * R2: enrollment now comes from v2 `enrollments` (many courses per user).
 * The quest/progress sections still read v1 shapes until R3 rewrites them.
 *
 * Sections:
 *   1. Continue where you left off — last in-progress quest, or first quest
 *   2. XP / streak / rank summary strip
 *   3. Daily quest callout
 *   4. Recent achievements row
 *   5. Quick-nav tiles
 *
 * Empty states (only legitimate ones):
 *   - 0 XP / no achievements → encouraging "Your first quest is waiting"
 *   - "Completed all quests" (edge case, encouraging too)
 *
 * NO "no course enrolled" empty state — that path is structurally impossible.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import {
  Zap,
  Flame,
  Trophy,
  ArrowRight,
  BookOpen,
  Code2,
  Star,
  Target,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Dashboard | 4RGE',
  description: 'Your 4RGE home hub.',
};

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
];

function computeRank(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const rankIndex = Math.min(
    Math.floor((level - 1) / 2),
    RANK_TITLES.length - 1
  );
  return { level, rank: RANK_TITLES[rankIndex] };
}

/* ─── Stat Pill ───────────────────────────────────────────────── */
function StatPill({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div
      className="flex flex-col items-center gap-1 px-4 py-3 border-2 bg-[#12151C]"
      style={{ borderColor: accent }}
    >
      <div className="text-xl" style={{ color: accent }}>
        {icon}
      </div>
      <span
        className="font-mono font-black text-lg leading-none"
        style={{ color: accent }}
      >
        {value}
      </span>
      <span className="font-mono text-[9px] uppercase tracking-widest text-[#8A92A6]">
        {label}
      </span>
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────────── */
export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Fetch profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, avatar_url, total_xp, current_streak, display_name')
    .eq('id', user.id)
    .single();

  // Active v2 enrollments (RLS: own rows; courses readable when enrolled)
  const { data: enrollmentRows } = await supabase
    .from('enrollments')
    .select(
      'course_id, enrolled_at, courses(id, slug, title, code_label, term)'
    )
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('enrolled_at', { ascending: false });

  type MyCourse = {
    id: string;
    slug: string;
    title: string;
    code_label: string | null;
    term: string | null;
  };
  // Many-to-one embed: an object at runtime; the untyped client infers an array.
  const myCourses: MyCourse[] = (enrollmentRows ?? []).flatMap((e) =>
    ([] as MyCourse[]).concat(
      (e.courses as unknown as MyCourse | MyCourse[] | null) ?? []
    )
  );
  const enrollment = myCourses[0]
    ? { track_name: myCourses[0].title, class_id: myCourses[0].slug }
    : null;
  const isEnrolled = myCourses.length > 0;

  // Fetch the user's quest progress
  const { data: progressRows } = await supabase
    .from('quest_progress')
    .select('quest_id, status, completed_at')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false });

  // Fetch all published quests
  const { data: allQuests } = await supabase
    .from('quests')
    .select('id, slug, title, xp_bounty, xp, module, order_in_module, track')
    .order('order_in_module', { ascending: true });

  const safeQuests = allQuests ?? [];
  const safeProgress = progressRows ?? [];

  const completedQuestIds = new Set(
    safeProgress.filter((p) => p.status === 'completed').map((p) => p.quest_id)
  );
  const inProgressQuestId = safeProgress.find(
    (p) => p.status === 'in_progress' && !completedQuestIds.has(p.quest_id)
  )?.quest_id;

  // The "continue" quest:
  // Priority: in_progress → first uncompleted → first quest
  const continueQuest =
    safeQuests.find((q) => q.id === inProgressQuestId) ??
    safeQuests.find((q) => !completedQuestIds.has(q.id)) ??
    safeQuests[0] ??
    null;

  // Compute daily quest: first uncompleted quest of today (simplified: same as continue for now)
  const dailyQuest = continueQuest;

  // Fetch achievements
  const { data: earnedAchievements } = await supabase
    .from('user_achievements')
    .select('achievement_id, earned_at')
    .eq('user_id', user.id)
    .order('earned_at', { ascending: false })
    .limit(4);

  const xp = profile?.total_xp ?? 0;
  const streak = profile?.current_streak ?? 0;
  const { level, rank } = computeRank(xp);
  const completedCount = completedQuestIds.size;
  const totalCount = safeQuests.length;
  const completionPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const isNewUser = xp === 0 && completedCount === 0;

  return (
    <div className="flex flex-col min-h-screen bg-[#0B0D12]">
      {/* Page Header */}
      <div className="flex items-center justify-between h-14 px-6 border-b-2 border-[#262B38] bg-[#0B0D12] sticky top-0 z-10">
        <div>
          <h1 className="text-sm font-black uppercase tracking-widest text-[#E8EAF0]">
            Dashboard
          </h1>
        </div>
        {isEnrolled && (
          <Badge variant="cyan" size="sm">
            {enrollment?.track_name}
          </Badge>
        )}
      </div>

      <div className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-8">
        {!isEnrolled ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
            <div className="border-2 border-[#00F0FF] bg-[#12151C] [box-shadow:var(--shadow-brutal-cyan)] p-12 max-w-lg flex flex-col items-center">
              <Zap className="w-16 h-16 text-[#00F0FF] mb-6" />
              <h2 className="text-2xl font-black uppercase tracking-tight text-[#E8EAF0] mb-2">
                No course enrolled yet.
              </h2>
              <p className="text-[#8A92A6] mb-8 text-sm">
                Browse the catalog and enroll in a course to start earning XP.
              </p>
              <Link href="/courses">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Browse Courses <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* ── Your courses (v2 enrollments) ───────────────── */}
            <section aria-labelledby="courses-heading">
              <h2
                id="courses-heading"
                className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3"
              >
                Your courses
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2">
                {myCourses.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/courses/${c.slug}`}
                      className="block border-2 border-[#262B38] bg-[#12151C] p-4 [box-shadow:var(--shadow-brutal)] hover:border-[#00F0FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00F0FF]"
                    >
                      {c.code_label && (
                        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#00F0FF]">
                          {c.code_label}
                          {c.term ? ` · ${c.term}` : ''}
                        </p>
                      )}
                      <p className="mt-1 font-bold text-[#E8EAF0]">{c.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {/* ── Welcome / encouragement ─────────────────────── */}
            {isNewUser && (
              <div className="border-2 border-[#00F0FF] bg-[#00F0FF]/5 [box-shadow:var(--shadow-brutal-cyan)] p-5 flex items-start gap-4">
                <div className="w-10 h-10 bg-[#00F0FF] flex items-center justify-center shrink-0 border-2 border-[#262B38]">
                  <Star className="w-5 h-5 text-black fill-current" />
                </div>
                <div>
                  <p className="font-mono font-bold text-[#00F0FF] text-sm uppercase tracking-wider">
                    Your first quest is waiting
                  </p>
                  <p className="text-sm text-[#8A92A6] mt-1">
                    You&apos;re enrolled in{' '}
                    <strong className="text-[#E8EAF0]">
                      {enrollment?.track_name ?? 'Dart Foundations'}
                    </strong>
                    . Hit &ldquo;Continue&rdquo; below to start coding —
                    you&apos;ll earn your first XP in under 5 minutes.
                  </p>
                </div>
              </div>
            )}

            {/* ── Continue quest card ──────────────────────────── */}
            {continueQuest && (
              <section aria-labelledby="continue-heading">
                <h2
                  id="continue-heading"
                  className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3"
                >
                  Continue where you left off
                </h2>
                <div className="border-2 border-[#00F0FF] bg-[#12151C] [box-shadow:var(--shadow-brutal-cyan)] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-[#00F0FF]/10 border-2 border-[#00F0FF] flex items-center justify-center shrink-0">
                      {continueQuest.track === 'B' ? (
                        <BookOpen className="w-6 h-6 text-[#00F0FF]" />
                      ) : (
                        <Code2 className="w-6 h-6 text-[#00F0FF]" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="cyan" size="sm">
                          Track {continueQuest.track}
                        </Badge>
                        {completedQuestIds.has(continueQuest.id) && (
                          <Badge variant="green" size="sm">
                            Completed
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-black text-base text-[#E8EAF0] uppercase tracking-tight">
                        {continueQuest.title}
                      </h3>
                      <p className="text-sm text-[#8A92A6] mt-0.5">
                        +{continueQuest.xp_bounty ?? continueQuest.xp ?? 0} XP
                        on completion
                      </p>
                    </div>
                  </div>
                  <Link href={`/quest/${continueQuest.slug}`}>
                    <Button
                      id="btn-continue-quest"
                      variant="primary"
                      size="md"
                      className="gap-2 whitespace-nowrap"
                    >
                      Continue
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </section>
            )}

            {/* ── Stats strip ─────────────────────────────────── */}
            <section aria-label="Your stats">
              <h2 className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3">
                Your stats
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatPill
                  icon={<Zap className="w-5 h-5 fill-current" />}
                  label="Total XP"
                  value={xp.toLocaleString()}
                  accent="#00FF66"
                />
                <StatPill
                  icon={<Flame className="w-5 h-5 fill-current" />}
                  label="Day Streak"
                  value={`${streak}d`}
                  accent="#FF0055"
                />
                <StatPill
                  icon={<Star className="w-5 h-5 fill-current" />}
                  label={`Level ${level}`}
                  value={rank.split(' ')[0]}
                  accent="#FFC94D"
                />
                <StatPill
                  icon={<CheckCircle2 className="w-5 h-5" />}
                  label="Completed"
                  value={`${completedCount}/${totalCount}`}
                  accent="#00F0FF"
                />
              </div>
            </section>

            {/* ── Progress bar ─────────────────────────────────── */}
            <div className="border-2 border-[#262B38] bg-[#12151C] p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6]">
                  Module progress
                </span>
                <span className="font-mono text-[10px] font-bold text-[#00FF66]">
                  {completionPct}%
                </span>
              </div>
              <div className="h-2 bg-[#262B38] relative overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[#00FF66] transition-all duration-700"
                  style={{ width: `${completionPct}%` }}
                  role="progressbar"
                  aria-valuenow={completionPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Module completion"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* ── Daily quest ──────────────────────────────────── */}
              <section aria-labelledby="daily-heading">
                <h2
                  id="daily-heading"
                  className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3"
                >
                  Daily quest
                </h2>
                {dailyQuest ? (
                  <Card variant="elevated">
                    <CardContent className="pt-4 flex flex-col gap-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="amber" size="sm">
                          2× XP Today
                        </Badge>
                        <Badge variant="default" size="sm">
                          Track {dailyQuest.track}
                        </Badge>
                      </div>
                      <p className="font-black text-sm uppercase tracking-tight text-[#E8EAF0]">
                        {dailyQuest.title}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#8A92A6] font-mono">
                          +{(dailyQuest.xp_bounty ?? dailyQuest.xp ?? 0) * 2} XP
                          today only
                        </span>
                        <Link href={`/quest/${dailyQuest.slug}`}>
                          <Button
                            id="btn-daily-quest"
                            variant="secondary"
                            size="sm"
                            className="gap-1"
                          >
                            <Target className="w-3.5 h-3.5" />
                            Start
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card variant="inset">
                    <CardContent className="pt-4 text-center py-8">
                      <p className="font-mono text-sm text-[#00FF66] font-bold uppercase">
                        All quests completed! 🎉
                      </p>
                      <p className="text-xs text-[#8A92A6] mt-1">
                        New content is on the way.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </section>

              {/* ── Recent achievements ──────────────────────────── */}
              <section aria-labelledby="achievements-heading">
                <h2
                  id="achievements-heading"
                  className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3"
                >
                  Recent achievements
                </h2>
                {earnedAchievements && earnedAchievements.length > 0 ? (
                  <Card variant="default">
                    <CardContent className="pt-4 flex flex-wrap gap-2">
                      {earnedAchievements.map((a) => (
                        <Badge key={a.achievement_id} variant="amber" size="md">
                          🏅 {a.achievement_id}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>
                ) : (
                  <Card variant="inset">
                    <CardContent className="pt-4 py-8 text-center">
                      <Trophy className="w-8 h-8 text-[#FFC94D] mx-auto mb-2 opacity-40" />
                      <p className="font-mono text-xs text-[#8A92A6] uppercase tracking-widest">
                        Complete your first quest to earn badges
                      </p>
                    </CardContent>
                  </Card>
                )}
              </section>
            </div>

            {/* ── Quick-nav tiles ──────────────────────────────── */}
            <section aria-labelledby="quicknav-heading">
              <h2
                id="quicknav-heading"
                className="font-mono text-[10px] uppercase tracking-widest text-[#8A92A6] mb-3"
              >
                Quick nav
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  {
                    href: enrollment?.class_id
                      ? `/courses/${enrollment.class_id}`
                      : '/courses',
                    icon: BookOpen,
                    label: 'Curriculum Map',
                    desc: `${completedCount} / ${totalCount} quests`,
                    accent: '#00F0FF',
                  },
                  {
                    href: '/leaderboard',
                    icon: Trophy,
                    label: 'Leaderboard',
                    desc: 'See the top ranks',
                    accent: '#FFC94D',
                  },
                  {
                    href: '/sandbox',
                    icon: Code2,
                    label: 'Free Sandbox',
                    desc: 'Experiment freely',
                    accent: '#00FF66',
                  },
                ].map(({ href, icon: Icon, label, desc, accent }) => (
                  <Link key={href} href={href}>
                    <div
                      className="border-2 bg-[#12151C] p-4 flex flex-col gap-2 hover:bg-[#1A1E28] transition-colors press-down h-full"
                      style={{
                        borderColor: '#262B38',
                        boxShadow: `2px 2px 0 0 ${accent}`,
                      }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: accent }}
                        aria-hidden
                      />
                      <p className="font-mono font-black text-xs uppercase tracking-wider text-[#E8EAF0]">
                        {label}
                      </p>
                      <p className="text-[10px] text-[#8A92A6]">{desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
