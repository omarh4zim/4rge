import { describe, it, expect } from 'vitest';
import { gradeQuiz, parseKey, parseQuiz } from '../lib/items/quiz';

const quiz = parseQuiz({
  questions: [
    {
      id: 'q1',
      prompt: 'final vs const?',
      choices: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
    },
    {
      id: 'q2',
      prompt: 'Pick two',
      multiple: true,
      choices: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
        { id: 'c', text: 'C' },
      ],
    },
    {
      id: 'q3',
      prompt: 'Third',
      choices: [
        { id: 'x', text: 'X' },
        { id: 'y', text: 'Y' },
      ],
    },
  ],
})!;
const key = parseKey({ q1: 'b', q2: ['a', 'c'], q3: 'y' })!;

describe('quiz grading', () => {
  it('parses the stored shapes', () => {
    expect(quiz.questions).toHaveLength(3);
    expect(key).toEqual({ q1: ['b'], q2: ['a', 'c'], q3: ['y'] });
    expect(parseQuiz({ questions: [] })).toBeNull();
    expect(parseKey({ q1: 3 })).toBeNull();
  });

  it('all correct passes', () => {
    const r = gradeQuiz(quiz, key, { q1: ['b'], q2: ['c', 'a'], q3: ['y'] });
    expect(r).toMatchObject({ correct: 3, total: 3, passed: true });
  });

  it('multi-select needs exactly the right set', () => {
    const r = gradeQuiz(quiz, key, { q1: ['b'], q2: ['a'], q3: ['y'] });
    expect(r.results.q2).toBe(false);
    expect(r.passed).toBe(false); // 2/3 < 70%
  });

  it('ticking every choice is not a free pass', () => {
    const r = gradeQuiz(quiz, key, {
      q1: ['a', 'b'],
      q2: ['a', 'b', 'c'],
      q3: ['x', 'y'],
    });
    expect(r.correct).toBe(0);
  });

  it('ignores unknown choice ids and duplicates', () => {
    const r = gradeQuiz(quiz, key, {
      q1: ['b', 'b', 'zzz'],
      q2: ['a', 'c'],
      q3: ['y'],
    });
    expect(r.correct).toBe(3);
  });

  it('a question missing from the key is never correct', () => {
    const r = gradeQuiz(
      quiz,
      { q1: ['b'] },
      { q1: ['b'], q2: ['a', 'c'], q3: ['y'] }
    );
    expect(r.correct).toBe(1);
  });
});
