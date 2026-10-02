/**
 * Achievement catalog (doc 04). Earned achievements are rows in
 * `user_achievements` keyed by these ids; awarding happens server-side (R5).
 * Unknown ids still render, with a generic badge, so old rows never break a page.
 */

export type Achievement = {
  id: string;
  icon: string;
  title: string;
  description: string;
};

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 'first_render',
    icon: '🎨',
    title: 'First Render',
    description: 'Ran your first Flutter app.',
  },
  {
    id: 'first_pass',
    icon: '✅',
    title: 'First Pass',
    description: 'Passed your first graded quest.',
  },
  {
    id: 'no_hints',
    icon: '🧠',
    title: 'No Hints Hero',
    description: 'Passed a quest without hints.',
  },
  {
    id: 'streak_7',
    icon: '🔥',
    title: '7-Day Streak',
    description: 'Learned seven days in a row.',
  },
  {
    id: 'bug_squasher',
    icon: '🐛',
    title: 'Bug Squasher',
    description: 'Fixed 10 failing runs.',
  },
  {
    id: 'layout_master',
    icon: '📐',
    title: 'Layout Master',
    description: 'Finished every layout quest in a course.',
  },
  {
    id: 'night_owl',
    icon: '🦉',
    title: 'Night Owl',
    description: 'Shipped code after midnight.',
  },
  {
    id: 'capstone',
    icon: '🏁',
    title: 'Capstone Complete',
    description: 'Finished a course capstone.',
  },
  {
    id: 'helper',
    icon: '🤝',
    title: 'Helper',
    description: 'Helped a classmate in class Q&A.',
  },
  {
    id: 'showed_up',
    icon: '📡',
    title: 'Showed Up',
    description: 'Joined a Live Class.',
  },
];

const BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

export function achievementFor(id: string): Achievement {
  return (
    BY_ID.get(id) ?? {
      id,
      icon: '🏅',
      title: id.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      description: 'Achievement unlocked.',
    }
  );
}
