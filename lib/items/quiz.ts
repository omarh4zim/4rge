/**
 * Quizzes (doc 06): questions live in `course_items.quiz`, correct choice ids
 * in `quiz_secrets.answers` (service role only). Grading happens on the
 * server; the client only learns which questions were right, never the key.
 */
import { z } from 'zod';

export const PASS_RATIO = 0.7;

const choice = z.object({ id: z.string().min(1), text: z.string() });
const question = z.object({
  id: z.string().min(1),
  prompt: z.string(),
  multiple: z.boolean().optional().default(false),
  choices: z.array(choice).min(2),
});
const quizSchema = z.object({ questions: z.array(question).min(1) });

export type Quiz = z.infer<typeof quizSchema>;
export type QuizAnswers = Record<string, string[]>;

export function parseQuiz(raw: unknown): Quiz | null {
  const r = quizSchema.safeParse(raw);
  return r.success ? r.data : null;
}

/** Secret key: { questionId: "b" | ["a","c"] }. Anything else → null. */
export function parseKey(raw: unknown): QuizAnswers | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: QuizAnswers = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string') out[k] = [v];
    else if (Array.isArray(v) && v.every((x) => typeof x === 'string'))
      out[k] = v as string[];
    else return null;
  }
  return out;
}

export const submissionSchema = z.record(
  z.string().max(100),
  z.array(z.string().max(100)).max(20)
);

export type QuizResult = {
  correct: number;
  total: number;
  passed: boolean;
  /** questionId → right/wrong. No correct answers are revealed. */
  results: Record<string, boolean>;
};

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length &&
  [...a].sort().join('\u0000') === [...b].sort().join('\u0000');

export function gradeQuiz(
  quiz: Quiz,
  key: QuizAnswers,
  submitted: QuizAnswers
): QuizResult {
  const results: Record<string, boolean> = {};
  let correct = 0;
  for (const q of quiz.questions) {
    const valid = new Set(q.choices.map((c) => c.id));
    const given = [
      ...new Set((submitted[q.id] ?? []).filter((id) => valid.has(id))),
    ];
    const ok =
      key[q.id] !== undefined && given.length > 0 && sameSet(given, key[q.id]);
    results[q.id] = ok;
    if (ok) correct++;
  }
  const total = quiz.questions.length;
  return {
    correct,
    total,
    passed: total > 0 && correct / total >= PASS_RATIO,
    results,
  };
}
