/**
 * Loads a course for a signed-in user, by slug. RLS decides visibility:
 * a private course the user doesn't own or belong to simply isn't returned,
 * so callers 404 (doc 11: never a "no permission" page that confirms it exists).
 */
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

type Client = Awaited<ReturnType<typeof createClient>>;

export type LoadedCourse = {
  id: string;
  slug: string;
  title: string;
  codeLabel: string | null;
  description: string | null;
  term: string | null;
  coverColor: string | null;
  visibility: 'public' | 'private';
  ownerId: string;
  leaderboardHidden: boolean;
  isOwner: boolean;
  enrolled: boolean;
};

export async function loadCourse(
  supabase: Client,
  slug: string,
  userId: string
): Promise<LoadedCourse | null> {
  const { data: c } = await supabase
    .from('courses')
    .select(
      'id, slug, title, code_label, description, term, cover_color, visibility, owner_id, leaderboard_hidden, status'
    )
    .eq('slug', slug)
    .maybeSingle();
  if (!c) return null;
  const isOwner = c.owner_id === userId;
  // Drafts are for their owner only (the builder lands in R6).
  if (c.status !== 'published' && !isOwner) return null;

  const { data: e } = await supabase
    .from('enrollments')
    .select('status')
    .eq('course_id', c.id)
    .eq('user_id', userId)
    .maybeSingle();

  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    codeLabel: c.code_label,
    description: c.description,
    term: c.term,
    coverColor: c.cover_color,
    visibility: c.visibility,
    ownerId: c.owner_id,
    leaderboardHidden: c.leaderboard_hidden,
    isOwner,
    enrolled: e?.status === 'active',
  };
}

/**
 * Per-request cached (keyed by slug + user), so a segment layout can 404
 * before streaming starts (a notFound() under a loading boundary answers
 * 200) and the page reuses the same result.
 */
export const getCourse = cache(async (slug: string, userId: string) =>
  loadCourse(await createClient(), slug, userId)
);

export function itemHref(slug: string, itemId: string): string {
  return `/courses/${encodeURIComponent(slug)}/items/${itemId}`;
}
