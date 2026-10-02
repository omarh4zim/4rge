import { describe, it, expect } from 'vitest';
import {
  buildPath,
  dueSoon,
  type OutlineModule,
  type PathItemInput,
} from '../lib/courses/path';

const mod = (id: string, position: number, released = true): OutlineModule => ({
  id,
  title: `Module ${id}`,
  description: null,
  position,
  release_at: released ? null : '2026-12-01T00:00:00Z',
  released,
});
const item = (
  id: string,
  module_id: string,
  position: number,
  due_at: string | null = null
): PathItemInput => ({
  id,
  module_id,
  kind: 'lesson',
  title: id,
  position,
  xp: 2,
  due_at,
});

const NOW = new Date('2026-10-02T12:00:00Z');

describe('buildPath', () => {
  it('orders modules and items by position, first not-done is next', () => {
    const p = buildPath(
      [mod('b', 2), mod('a', 1)],
      [item('a2', 'a', 2), item('a1', 'a', 1), item('b1', 'b', 1)],
      new Set(['a1']),
      NOW
    );
    expect(p.sections.map((s) => s.id)).toEqual(['a', 'b']);
    expect(p.sections[0].items.map((i) => [i.id, i.state])).toEqual([
      ['a1', 'done'],
      ['a2', 'next'],
    ]);
    expect(p.sections[1].items[0].state).toBe('open');
    expect(p.next?.id).toBe('a2');
    expect([p.done, p.total]).toEqual([1, 3]);
  });

  it('unreleased modules are locked and carry no items', () => {
    const p = buildPath(
      [mod('a', 1), mod('z', 2, false)],
      [item('a1', 'a', 1)],
      new Set(),
      NOW
    );
    expect(p.sections[1]).toMatchObject({
      locked: true,
      items: [],
      releaseAt: '2026-12-01T00:00:00Z',
    });
    expect(p.total).toBe(1);
  });

  it('items with a due date are "due"; past it they are overdue', () => {
    const p = buildPath(
      [mod('a', 1)],
      [
        item('a1', 'a', 1),
        item('a2', 'a', 2, '2026-10-01T00:00:00Z'),
        item('a3', 'a', 3, '2026-10-09T00:00:00Z'),
      ],
      new Set(),
      NOW
    );
    expect(p.sections[0].items.map((i) => [i.state, i.overdue])).toEqual([
      ['next', false],
      ['due', true],
      ['due', false],
    ]);
  });

  it('a finished course has no next item', () => {
    const p = buildPath(
      [mod('a', 1)],
      [item('a1', 'a', 1, '2026-10-01T00:00:00Z')],
      new Set(['a1']),
      NOW
    );
    expect(p.next).toBeNull();
    expect(p.sections[0].items[0]).toMatchObject({
      state: 'done',
      overdue: false,
    });
  });

  it('items in modules missing from the outline are ignored', () => {
    const p = buildPath([mod('a', 1)], [item('x1', 'x', 1)], new Set(), NOW);
    expect(p.total).toBe(0);
  });

  it('dueSoon: not done, inside the window, overdue first', () => {
    const p = buildPath(
      [mod('a', 1)],
      [
        item('far', 'a', 1, '2026-11-30T00:00:00Z'),
        item('soon', 'a', 2, '2026-10-05T00:00:00Z'),
        item('late', 'a', 3, '2026-09-30T00:00:00Z'),
        item('done', 'a', 4, '2026-10-03T00:00:00Z'),
      ],
      new Set(['done']),
      NOW
    );
    expect(dueSoon(p, 7 * 86_400_000, NOW).map((i) => i.id)).toEqual([
      'late',
      'soon',
    ]);
  });

  it('materials and replays are optional: never next, not counted', () => {
    const p = buildPath(
      [mod('a', 1)],
      [
        { ...item('pdf', 'a', 1), kind: 'material' },
        item('l1', 'a', 2),
        { ...item('rep', 'a', 3), kind: 'replay' },
      ],
      new Set(),
      NOW
    );
    expect(p.next?.id).toBe('l1');
    expect(p.total).toBe(1);
    expect(p.sections[0].items.map((i) => i.state)).toEqual([
      'open',
      'next',
      'open',
    ]);
  });
});
