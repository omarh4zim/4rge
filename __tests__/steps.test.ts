import { describe, expect, it } from 'vitest';
import { planSteps, stepLabel } from '@/lib/student/steps';

const sections = [
  { heading: 'Keys and values' },
  { heading: 'Reading a value by its key' },
  { heading: 'Typed maps' },
  { heading: 'Common mistakes' },
  { heading: 'For the exam' },
];

describe('planSteps', () => {
  it('puts each check after the section it tests and each example after the section it shows', () => {
    const steps = planSteps({
      sections,
      checks: [{ section: 1 }, { section: 3 }, { section: 3 }, { section: 4 }],
      examples: [
        { title: 'A map literal', section: 1 },
        { title: 'Maps with types', section: 3 },
      ],
    });
    expect(steps.map((s) => [s.kind, s.title])).toEqual([
      ['start', 'Before you start'],
      ['section', 'Keys and values'],
      ['example', 'A map literal'],
      ['section', 'Reading a value by its key'],
      ['section', 'Typed maps'],
      ['example', 'Maps with types'],
      ['section', 'Common mistakes'],
      ['section', 'For the exam'],
      ['practice', 'Practice'],
    ]);
    expect(steps[1]).toMatchObject({ section: 0, checks: [0] });
    expect(steps[4]).toMatchObject({ section: 2, checks: [1, 2] });
    expect(steps[6]).toMatchObject({ section: 3, checks: [3] });
  });

  it('collects checks without a section into a closing check before practice', () => {
    const steps = planSteps({
      sections,
      checks: [{}, { section: 2 }, { section: 99 }, { section: null }],
      examples: [],
    });
    expect(steps.at(-2)).toEqual({
      kind: 'quiz',
      title: 'Check yourself',
      checks: [0, 2, 3],
    });
    expect(steps.at(-1)?.kind).toBe('practice');
  });

  it('places examples without a section after the last teaching section', () => {
    const steps = planSteps({
      sections,
      checks: [],
      examples: [{ title: 'Extra' }],
    });
    const at = steps.findIndex((s) => s.kind === 'example');
    expect(steps[at - 1].title).toBe('Typed maps');
    expect(steps[at + 1].title).toBe('Common mistakes');
  });

  it('still works for a topic with no sections', () => {
    const steps = planSteps({
      sections: [],
      checks: [{ section: 1 }],
      examples: [{ title: 'Only example', section: 2 }],
    });
    expect(steps.map((s) => s.kind)).toEqual([
      'start',
      'example',
      'quiz',
      'practice',
    ]);
  });

  it('labels example steps so Next buttons name them', () => {
    expect(
      stepLabel({ kind: 'example', title: 'A map literal', example: 0 })
    ).toBe('Example: A map literal');
    expect(stepLabel({ kind: 'practice', title: 'Practice' })).toBe('Practice');
  });
});
