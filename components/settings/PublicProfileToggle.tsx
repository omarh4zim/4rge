'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

/**
 * Public profile opt-in (doc 04), off by default. Saves on toggle. Off: no
 * /u/[username] page for others and no row on the global leaderboard; your
 * teachers and private-class classmates still see your name and course XP.
 */
export function PublicProfileToggle({
  userId,
  username,
  initial,
}: {
  userId: string;
  username: string;
  initial: boolean;
}) {
  const [on, setOn] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const next = !on;
    setPending(true);
    setError(null);
    const { error: e } = await createClient()
      .from('profiles')
      .update({ public_profile: next })
      .eq('id', userId);
    setPending(false);
    if (e) setError("That didn't save. Check your connection and try again.");
    else setOn(next);
  }

  return (
    <div id="public-profile" className="scroll-mt-20 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p
            id="public-profile-label"
            className="font-mono text-xs font-bold uppercase tracking-widest text-text"
          >
            Public profile
          </p>
          <p id="public-profile-help" className="mt-1 text-sm text-muted">
            {on ? (
              <>
                Anyone can see{' '}
                {username ? (
                  <Link
                    href={`/u/${encodeURIComponent(username)}`}
                    className="text-cyan underline underline-offset-4"
                  >
                    /u/{username}
                  </Link>
                ) : (
                  'your profile'
                )}{' '}
                (XP, streak, badges, activity), and you appear on the global
                leaderboard.
              </>
            ) : (
              <>
                Private. Only your teachers and classmates in private classes
                see your name and course XP. You&apos;re hidden from the global
                leaderboard.
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="public-profile-label"
          aria-describedby="public-profile-help"
          disabled={pending}
          onClick={toggle}
          className={`relative inline-flex h-11 w-20 shrink-0 items-center border-2 px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan disabled:opacity-60 motion-reduce:transition-none ${
            on ? 'border-green bg-green/15' : 'border-border bg-bg'
          }`}
        >
          <span
            aria-hidden
            className={`flex h-7 w-8 items-center justify-center border-2 font-mono text-[10px] font-black transition-transform motion-reduce:transition-none ${
              on
                ? 'translate-x-9 border-green bg-green text-black'
                : 'translate-x-0 border-border bg-elevated text-muted'
            }`}
          >
            {on ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-magenta">
          {error}
        </p>
      )}
    </div>
  );
}
