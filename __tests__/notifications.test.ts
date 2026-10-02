import { describe, it, expect } from 'vitest';
import { describeNotification } from '../lib/notifications';
import { achievementFor } from '../lib/gamification/achievements';

const base = { id: 1, read_at: null, created_at: '2026-10-02T10:00:00Z' };

describe('describeNotification', () => {
  it('announcement links to the course', () => {
    const v = describeNotification({
      ...base,
      kind: 'announcement',
      payload: { course_title: 'Mobile Apps', course_slug: 'mobile-apps' },
    });
    expect(v.text).toBe('New announcement in Mobile Apps');
    expect(v.href).toBe('/courses/mobile-apps');
    expect(v.unread).toBe(true);
  });

  it('achievement uses the catalog title', () => {
    const v = describeNotification({
      ...base,
      read_at: '2026-10-02T11:00:00Z',
      kind: 'achievement',
      payload: { achievement_id: 'streak_7' },
    });
    expect(v.text).toBe('Achievement unlocked: 7-Day Streak');
    expect(v.unread).toBe(false);
  });

  it('survives junk payloads', () => {
    const v = describeNotification({ ...base, kind: 'weird', payload: null });
    expect(v.text).toBe('You have an update');
    expect(v.href).toBeNull();
  });

  it('slugs are encoded', () => {
    const v = describeNotification({
      ...base,
      kind: 'live_started',
      payload: { course_slug: '../x?y', course_title: 'C' },
    });
    expect(v.href).toBe('/courses/..%2Fx%3Fy');
  });
});

describe('achievementFor', () => {
  it('unknown ids get a readable fallback', () => {
    expect(achievementFor('mystery_badge').title).toBe('Mystery Badge');
  });
});
