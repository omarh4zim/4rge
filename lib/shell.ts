/**
 * Data for the authenticated top bar (doc 05 §App shell): profile stats, the
 * latest notifications, recent achievements and any live session in the
 * user's courses. One place, used by the (app) and (public) layouts.
 * Runs with the user's own client, so RLS scopes every query.
 */
import type { createClient } from '@/lib/supabase/server';
import {
  describeNotification,
  type NotificationView,
} from '@/lib/notifications';

type Client = Awaited<ReturnType<typeof createClient>>;

export type ShellData = {
  xp: number;
  streak: number;
  username: string;
  avatarUrl: string;
  role: 'teacher' | 'student';
  notifications: NotificationView[];
  achievements: { id: string; earnedAt: string }[];
  live: { courseSlug: string; courseTitle: string } | null;
};

export type ShellProfile = {
  username: string;
  avatar_url: string | null;
  total_xp: number;
  current_streak: number;
  account_type: string | null;
};

export async function loadShell(
  supabase: Client,
  userId: string,
  profile: ShellProfile
): Promise<ShellData> {
  const [notes, badges, live] = await Promise.all([
    supabase
      .from('notifications')
      .select('id, kind, payload, read_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('user_achievements')
      .select('achievement_id, earned_at')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })
      .limit(5),
    supabase
      .from('live_sessions')
      .select('course_id, courses(slug, title)')
      .eq('status', 'live')
      .order('started_at', { ascending: false })
      .limit(1),
  ]);

  const liveCourse = live.data?.[0]?.courses ?? null;
  return {
    xp: profile.total_xp ?? 0,
    streak: profile.current_streak ?? 0,
    username: profile.username,
    avatarUrl: profile.avatar_url ?? '',
    role: profile.account_type === 'teacher' ? 'teacher' : 'student',
    notifications: (notes.data ?? []).map(describeNotification),
    achievements: (badges.data ?? []).map((b) => ({
      id: b.achievement_id,
      earnedAt: b.earned_at,
    })),
    live: liveCourse
      ? { courseSlug: liveCourse.slug, courseTitle: liveCourse.title }
      : null,
  };
}
