import { createClient } from '@/lib/supabase/server';
import type { SnippetSummary } from '@/app/actions/snippets';
import { SandboxClient, type SandboxStart } from './SandboxClient';

export const metadata = { title: 'Sandbox · 4RGE' };

/**
 * The Flutter sandbox (doc 13 §3).
 *   ?template=<id>  start from a template
 *   ?snippet=<id>   open one of your snippets
 *   ?fork=<slug>    start from someone's shared snippet (saved as your own fork)
 */
export default async function SandboxPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; snippet?: string; fork?: string }>;
}) {
  const { template, snippet, fork } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: list, error: listError } = await supabase
    .from('snippets')
    .select('id, title, is_public, share_slug, updated_at')
    .eq('owner_id', user!.id)
    .order('updated_at', { ascending: false })
    .limit(100);

  let start: SandboxStart = { kind: 'template', templateId: template };
  let notice: string | null = null;

  if (snippet) {
    const { data } = /^[0-9a-f-]{36}$/i.test(snippet)
      ? await supabase
          .from('snippets')
          .select('id, title, code, is_public, share_slug, updated_at')
          .eq('id', snippet)
          .eq('owner_id', user!.id)
          .maybeSingle()
      : { data: null };
    if (data) start = { kind: 'snippet', snippet: data };
    else
      notice =
        "That snippet doesn't exist or isn't yours. Here's a fresh start.";
  } else if (fork) {
    const { data } = /^[A-Za-z0-9]{6,32}$/.test(fork)
      ? await supabase
          .from('snippets')
          .select('title, code')
          .eq('share_slug', fork)
          .eq('is_public', true)
          .maybeSingle()
      : { data: null };
    if (data)
      start = { kind: 'fork', slug: fork, title: data.title, code: data.code };
    else notice = 'That shared snippet is no longer available.';
  }

  return (
    <SandboxClient
      userId={user!.id}
      start={start}
      snippets={(list ?? []) as SnippetSummary[]}
      listError={Boolean(listError)}
      notice={notice}
    />
  );
}
