import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Code2, EyeOff, Flame, Star, Zap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { computeRank } from '@/lib/gamification/rank';
import { ACHIEVEMENTS, achievementFor } from '@/lib/gamification/achievements';
import { ActivityHeatmap } from '@/components/profile/ActivityHeatmap';

type Props = { params: Promise<{ username: string }> };

function decode(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${decode(username) ?? username} · 4RGE` };
}

/**
 * Public profile (doc 05 §12), readable signed out: public fields only
 * (public_profiles view), badges and daily XP via read-only RPCs.
 * Opt-in (doc 04): a private profile is a 404 for everyone but its owner.
 */
export default async function PublicProfilePage({ params }: Props) {
  const username = decode((await params).username)?.toLowerCase() ?? '';
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(username)) notFound();

  const supabase = await createClient();
  const [{ data: profile }, { data: auth }] = await Promise.all([
    supabase
      .from('public_profiles')
      .select(
        'id, username, display_name, avatar_url, total_xp, current_streak, public_profile'
      )
      .eq('username', username)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);
  if (!profile?.username) notFound();
  // The view also shows classmates and teachers to each other; the page
  // itself is only for opted-in profiles (and yourself).
  const isMe = !!auth.user && auth.user.id === profile.id;
  if (!profile.public_profile && !isMe) notFound();

  const [{ data: badges }, { data: activity }, { data: shared }] =
    await Promise.all([
      supabase.rpc('profile_badges', { p_username: username }),
      supabase.rpc('profile_activity', { p_username: username }),
      // RLS returns only public snippets (or all of your own; filtered to public here).
      supabase
        .from('snippets')
        .select('title, share_slug, updated_at')
        .eq('owner_id', profile.id ?? '')
        .eq('is_public', true)
        .not('share_slug', 'is', null)
        .order('updated_at', { ascending: false })
        .limit(12),
    ]);

  const xp = profile.total_xp ?? 0;
  const { rank, level, progressToNext } = computeRank(xp);
  const earned = new Set((badges ?? []).map((b) => b.achievement_id));
  const extra = (badges ?? []).filter(
    (b) => !ACHIEVEMENTS.some((a) => a.id === b.achievement_id)
  );

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 md:px-6">
      {!profile.public_profile && (
        <p className="flex flex-wrap items-center gap-2 border-2 border-amber bg-amber/10 px-4 py-3 text-sm">
          <EyeOff className="h-4 w-4 shrink-0 text-amber" aria-hidden />
          <span>
            Only you can see this page. Your profile is private, so you&apos;re
            also hidden from the global leaderboard.
          </span>
          <Link
            href="/settings#public-profile"
            className="font-bold text-cyan underline underline-offset-4"
          >
            Make it public in Settings
          </Link>
        </p>
      )}
      <header className="flex flex-col gap-5 border-2 border-border bg-surface p-5 [box-shadow:var(--shadow-brutal)] sm:flex-row sm:items-center">
        {profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatars from storage/OAuth hosts
          <img
            src={profile.avatar_url}
            alt=""
            className="h-20 w-20 shrink-0 border-2 border-border object-cover"
          />
        ) : (
          <span className="flex h-20 w-20 shrink-0 items-center justify-center border-2 border-border bg-elevated font-mono text-2xl font-black text-cyan">
            {profile.username.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-black">
            {profile.display_name || `@${profile.username}`}
          </h1>
          <p className="font-mono text-sm text-muted">@{profile.username}</p>
          <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs font-bold uppercase tracking-widest">
            <span className="inline-flex items-center gap-1.5 border-2 border-amber px-2 py-1 text-amber">
              <Star className="h-3.5 w-3.5" aria-hidden /> {rank} · Lv{level}
            </span>
            <span className="inline-flex items-center gap-1.5 border-2 border-border px-2 py-1 text-green">
              <Zap className="h-3.5 w-3.5" aria-hidden /> {xp.toLocaleString()}{' '}
              XP
            </span>
            <span className="inline-flex items-center gap-1.5 border-2 border-border px-2 py-1 text-magenta">
              <Flame className="h-3.5 w-3.5" aria-hidden />{' '}
              {profile.current_streak ?? 0} day streak
            </span>
          </div>
          <div
            className="mt-3 h-2 max-w-sm border-2 border-border bg-bg"
            role="progressbar"
            aria-label={`Progress to level ${level + 1}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressToNext}
          >
            <div
              className="h-full bg-cyan"
              style={{ width: `${progressToNext}%` }}
            />
          </div>
        </div>
      </header>

      <section aria-labelledby="activity" className="space-y-3">
        <h2
          id="activity"
          className="font-mono text-sm font-black uppercase tracking-widest text-muted"
        >
          Activity
        </h2>
        <ActivityHeatmap
          days={(activity ?? []).map((a) => ({ day: a.day, xp: Number(a.xp) }))}
        />
      </section>

      <section aria-labelledby="badges" className="space-y-3">
        <h2
          id="badges"
          className="font-mono text-sm font-black uppercase tracking-widest text-muted"
        >
          Badges · {earned.size}
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ...ACHIEVEMENTS,
            ...extra.map((b) => achievementFor(b.achievement_id)),
          ].map((a) => {
            const has = earned.has(a.id);
            return (
              <li
                key={a.id}
                className={`flex items-center gap-3 border-2 px-3 py-3 ${
                  has
                    ? 'border-amber bg-amber/10'
                    : 'border-dashed border-border opacity-60'
                }`}
              >
                <span
                  className={`text-2xl ${has ? '' : 'grayscale'}`}
                  aria-hidden
                >
                  {a.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">
                    {a.title}
                    <span className="sr-only">
                      {has ? ' (earned)' : ' (not earned yet)'}
                    </span>
                  </span>
                  <span className="block text-xs text-muted">
                    {a.description}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="snippets" className="space-y-3">
        <h2
          id="snippets"
          className="font-mono text-sm font-black uppercase tracking-widest text-muted"
        >
          Shared snippets · {shared?.length ?? 0}
        </h2>
        {shared && shared.length > 0 ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {shared.map((s) => (
              <li key={s.share_slug}>
                <Link
                  href={`/s/${s.share_slug}`}
                  className="flex items-center gap-3 border-2 border-border bg-surface px-3 py-3 hover:border-cyan focus-visible:outline-2 focus-visible:outline-cyan"
                >
                  <Code2 className="h-5 w-5 shrink-0 text-cyan" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">
                      {s.title}
                    </span>
                    <time
                      dateTime={s.updated_at}
                      className="block font-mono text-[10px] text-muted"
                    >
                      {s.updated_at.slice(0, 10)}
                    </time>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-2 border-dashed border-border px-4 py-6 text-center text-sm text-muted">
            {isMe
              ? 'Share a snippet from the sandbox and it shows up here.'
              : 'No shared snippets yet.'}
          </p>
        )}
      </section>
    </div>
  );
}
