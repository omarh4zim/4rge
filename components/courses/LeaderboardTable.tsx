import Link from 'next/link';
import { Flame } from 'lucide-react';
import { computeRank } from '@/lib/gamification/rank';

export type LeaderboardRow = {
  rank: number;
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  xp: number;
  current_streak: number;
  is_me: boolean;
  /** Opted in to a public profile (doc 04); only then is /u/[username] a page. */
  is_public: boolean;
};

/** Public profile fields only (doc 04). The caller's own row is highlighted. */
export function LeaderboardTable({
  rows,
  caption,
  emptyText,
  xpLabel = 'XP',
}: {
  rows: LeaderboardRow[];
  caption: string;
  emptyText: string;
  /** e.g. "XP this week". Rank titles are shown only for total XP. */
  xpLabel?: string;
}) {
  const showRank = xpLabel === 'XP';
  if (rows.length === 0) {
    return (
      <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }
  return (
    <div className="border-2 border-border bg-surface [box-shadow:var(--shadow-brutal)]">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b-2 border-border font-mono text-[10px] uppercase tracking-widest text-muted">
          <tr>
            <th scope="col" className="w-14 px-3 py-2">
              #
            </th>
            <th scope="col" className="px-3 py-2">
              Learner
            </th>
            {showRank && (
              <th scope="col" className="hidden px-3 py-2 sm:table-cell">
                Rank
              </th>
            )}
            <th scope="col" className="px-3 py-2 text-right">
              {xpLabel}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const gap = i > 0 && r.rank > rows[i - 1].rank + 1 && r.is_me;
            const { rank, level } = computeRank(r.xp);
            return (
              <tr
                key={r.user_id}
                className={`border-t border-border ${r.is_me ? 'bg-cyan/10' : ''} ${gap ? 'border-t-2 border-dashed' : ''}`}
                aria-current={r.is_me ? 'true' : undefined}
              >
                <td
                  className={`px-3 py-2 font-mono font-black ${r.rank <= 3 ? 'text-amber' : 'text-muted'}`}
                >
                  {r.rank}
                </td>
                <td className="px-3 py-2">
                  <LearnerCell
                    href={
                      r.is_public || r.is_me
                        ? `/u/${encodeURIComponent(r.username)}`
                        : null
                    }
                  >
                    {r.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- avatars from storage/OAuth hosts
                      <img
                        src={r.avatar_url}
                        alt=""
                        className="h-7 w-7 shrink-0 border-2 border-border object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-border bg-elevated font-mono text-[10px] font-bold text-cyan">
                        {r.username.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-bold">
                        {r.display_name || `@${r.username}`}
                      </span>
                      <span className="block truncate font-mono text-[10px] text-muted">
                        @{r.username}
                        {r.is_me && ' · you'}
                        {r.current_streak > 0 && (
                          <span className="ml-2 text-magenta">
                            <Flame className="inline h-3 w-3" aria-hidden />{' '}
                            {r.current_streak}
                            <span className="sr-only"> day streak</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </LearnerCell>
                </td>
                {showRank && (
                  <td className="hidden px-3 py-2 font-mono text-xs text-muted sm:table-cell">
                    {rank} · Lv{level}
                  </td>
                )}
                <td className="px-3 py-2 text-right font-mono font-bold text-green">
                  {r.xp.toLocaleString()}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Links to the profile page only when there is one to see. */
function LearnerCell({
  href,
  children,
}: {
  href: string | null;
  children: React.ReactNode;
}) {
  const cls = 'flex min-w-0 items-center gap-2';
  return href ? (
    <Link href={href} className={`${cls} hover:text-cyan`}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}
