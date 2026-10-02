/**
 * Notification rows (doc 06: kind = announcement | due_soon | live_started |
 * achievement) → one line of text and a link. Payloads are written by the
 * server (R6/R8); anything unexpected falls back to a neutral line.
 */
import { achievementFor } from '@/lib/gamification/achievements';

export type NotificationRow = {
  id: number;
  kind: string;
  payload: unknown;
  read_at: string | null;
  created_at: string;
};

export type NotificationView = {
  id: number;
  text: string;
  href: string | null;
  unread: boolean;
  createdAt: string;
};

function str(payload: unknown, key: string): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const v = (payload as Record<string, unknown>)[key];
  return typeof v === 'string' && v.length > 0 ? v : null;
}

function courseHref(payload: unknown): string | null {
  const slug = str(payload, 'course_slug');
  return slug ? `/courses/${encodeURIComponent(slug)}` : null;
}

export function describeNotification(n: NotificationRow): NotificationView {
  const course = str(n.payload, 'course_title') ?? 'your course';
  let text: string;
  let href = courseHref(n.payload);
  switch (n.kind) {
    case 'announcement':
      text = `New announcement in ${course}`;
      break;
    case 'due_soon':
      text = `${str(n.payload, 'item_title') ?? 'An item'} is due soon in ${course}`;
      break;
    case 'live_started':
      text = `${course} is live now`;
      break;
    case 'achievement': {
      const id = str(n.payload, 'achievement_id');
      text = `Achievement unlocked: ${id ? achievementFor(id).title : 'new badge'}`;
      href = null;
      break;
    }
    default:
      text = 'You have an update';
  }
  return {
    id: n.id,
    text,
    href,
    unread: n.read_at === null,
    createdAt: n.created_at,
  };
}
