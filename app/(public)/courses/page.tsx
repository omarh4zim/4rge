import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import {
  CourseCard,
  type CourseCardData,
} from '@/components/courses/CourseCard';
import { EnrollButton } from '@/components/courses/EnrollButton';
import { JoinCodeBox } from '@/components/courses/JoinCodeBox';
import { courseProgress, teacherNames } from '@/lib/courses/progress';

export const metadata: Metadata = {
  title: 'Courses · 4RGE',
  description: 'Free Dart and Flutter courses, or join your class with a code.',
};

/**
 * Catalog (docs 05, 11): public + published courses only, readable signed
 * out. Private courses never appear here; they are joined by code.
 */
export default async function CoursesPage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  // Not-onboarded accounts browse like visitors (onboarding comes first).
  const { data: me } = authUser
    ? await supabase
        .from('profiles')
        .select('onboarded_at')
        .eq('id', authUser.id)
        .maybeSingle()
    : { data: null };
  const user = me?.onboarded_at ? authUser : null;

  const { data: rows, error } = await supabase
    .from('courses')
    .select(
      'id, slug, code_label, title, description, term, cover_color, owner_id'
    )
    .eq('visibility', 'public')
    .eq('status', 'published')
    .order('created_at', { ascending: true });
  if (error) console.error('catalog query failed:', error.code, error.message);

  const courses = rows ?? [];
  const ids = courses.map((c) => c.id);
  const [{ data: counts }, names, enrolled] = await Promise.all([
    ids.length
      ? supabase.rpc('course_item_counts', { p_course_ids: ids })
      : Promise.resolve({
          data: [] as { course_id: string; item_count: number }[],
        }),
    teacherNames(
      supabase,
      courses.map((c) => c.owner_id)
    ),
    user
      ? supabase
          .from('enrollments')
          .select('course_id')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .in('course_id', ids)
      : Promise.resolve({ data: [] as { course_id: string }[] }),
  ]);
  const countOf = new Map(
    (counts ?? []).map((c) => [c.course_id, c.item_count])
  );
  const enrolledIds = (enrolled.data ?? []).map((e) => e.course_id);
  const progress = user
    ? await courseProgress(supabase, user.id, enrolledIds)
    : new Map();

  const cards: CourseCardData[] = courses.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    codeLabel: c.code_label,
    description: c.description,
    term: c.term,
    coverColor: c.cover_color,
    teacher: names.get(c.owner_id) ?? null,
    itemCount: countOf.get(c.id) ?? 0,
  }));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 md:px-6">
      <header>
        <h1 className="text-3xl font-black uppercase tracking-tight">
          Courses
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Learn Dart and Flutter by writing real code. Pick a free course, or
          join your class with the code your teacher gave you.
        </p>
      </header>

      <JoinCodeBox signedIn={Boolean(user)} />

      <section aria-labelledby="public-courses" className="space-y-4">
        <h2
          id="public-courses"
          className="font-mono text-sm font-black uppercase tracking-widest text-muted"
        >
          Free courses
        </h2>
        {error ? (
          <p
            role="alert"
            className="border-2 border-danger bg-danger/10 p-4 text-sm text-danger"
          >
            We couldn&apos;t load the courses. Refresh the page to try again.
          </p>
        ) : cards.length === 0 ? (
          <p className="border-2 border-dashed border-border p-8 text-center text-sm text-muted">
            No free courses are open yet. Check back soon, or join your class
            with a code above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {cards.map((course) => {
              const p = progress.get(course.id);
              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  progress={p ?? null}
                  action={
                    p ? undefined : user ? (
                      <EnrollButton courseId={course.id} title={course.title} />
                    ) : (
                      <Link
                        href="/signup"
                        className="inline-flex h-11 items-center border-2 border-cyan bg-cyan px-4 font-mono text-xs font-bold uppercase tracking-widest text-black press-down [box-shadow:var(--shadow-brutal-white)]"
                      >
                        Sign up to start
                      </Link>
                    )
                  }
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
