import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getItem } from '@/lib/items/load';

/** Same as the course layout: a hidden or locked item is a real 404. */
export default async function ItemLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string; itemId: string }>;
}) {
  const { slug, itemId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (!(await getItem(slug, itemId, user.id))) notFound();
  return children;
}
