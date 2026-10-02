import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCourse } from '@/lib/courses/load';

/**
 * Visibility check above the page's loading boundary, so a private course
 * you can't see is a real HTTP 404 (doc 11), not a 200 with a 404 page.
 */
export default async function CourseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/courses/${slug}`)}`);
  if (!(await getCourse(slug, user.id))) notFound();
  return children;
}
