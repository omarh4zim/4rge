import { cache } from 'react';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { SharedSnippet } from './SharedSnippet';

type Props = { params: Promise<{ slug: string }> };

/** A shared snippet by its link, or null (not shared / unknown). */
const loadSnippet = cache(async (slug: string) => {
  if (!/^[A-Za-z0-9]{6,32}$/.test(slug)) return null;
  const supabase = await createClient();
  // get_shared_snippet resolves only while the snippet is shared, and names the
  // author only if their profile is public (doc 04 opt-in, doc 06).
  const { data } = await supabase.rpc('get_shared_snippet', { p_slug: slug });
  const row = data?.[0];
  if (!row) return null;
  return {
    title: row.title,
    code: row.code,
    updatedAt: row.updated_at,
    author: row.author,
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
