import { cache } from 'react';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { SharedSnippet } from './SharedSnippet';

type Props = { params: Promise<{ slug: string }> };

/** RLS returns the row only while it is public (doc 06 snippets policy). */
const loadSnippet = cache(async (slug: string) => {
  if (!/^[A-Za-z0-9]{6,32}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from('snippets')
    .select('title, code, owner_id, updated_at')
    .eq('share_slug', slug)
    .eq('is_public', true)
    .maybeSingle();
  if (!data) return null;
  // Credit the author only if their profile is public (doc 04 opt-in).
  const { data: author } = await supabase
    .from('public_profiles')
    .select('username, public_profile')
    .eq('id', data.owner_id)
    .maybeSingle();
  return {
    title: data.title,
    code: data.code,
    updatedAt: data.updated_at,
    author: author?.public_profile && author.username ? author.username : null,
  };
});

export async function generateMetadata({ params }: Props) {
  const snippet = await loadSnippet((await params).slug);
  return {
    title: snippet
      ? `${snippet.title} · 4RGE sandbox`
      : 'Snippet not found · 4RGE',
  };
}

/**
 * Shared snippet (doc 13 §3): read-only code, Run only on click (never
 * auto-runs someone else's code), Fork into your own sandbox.
 */
export default async function SharedSnippetPage({ params }: Props) {
  const { slug } = await params;
  const snippet = await loadSnippet(slug);
  if (!snippet) notFound();
  return <SharedSnippet slug={slug} {...snippet} />;
}
