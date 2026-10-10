/**
 * A topic as a sequence of steps (reports/Step by step coding lesson UX.md):
 * a start step, then each section followed by the quick checks that test it
 * and the examples that illustrate it, then any checks without a section,
 * then practice. Pure, so the server renders it and tests can pin it down.
 */

export type StepKind = 'start' | 'section' | 'example' | 'quiz' | 'practice';

export type PlannedStep =
  | { kind: 'start'; title: string }
  | { kind: 'section'; title: string; section: number; checks: number[] }
  | { kind: 'example'; title: string; example: number }
  | { kind: 'quiz'; title: string; checks: number[] }
  | { kind: 'practice'; title: string };

/** Closing sections (recap, mistakes, exam tips): unplaced examples go before them. */
const RECAP =
  /\b(common mistakes|for the exam|what we learned|summary|recap|remember)\b/i;

export function planSteps(input: {
  sections: { heading: string }[];
  checks: { section?: number | null }[];
  examples: { title: string; section?: number | null }[];
}): PlannedStep[] {
  const n = input.sections.length;
  const placed = (s: number | null | undefined): s is number =>
    typeof s === 'number' && Number.isInteger(s) && s >= 1 && s <= n;

  // Examples without a section go after the last teaching section.
  let lastTeaching = n;
  while (
    lastTeaching > 1 &&
    RECAP.test(input.sections[lastTeaching - 1].heading)
  )
    lastTeaching--;
  const exampleAt = (s: number | null | undefined) =>
    placed(s) ? s : lastTeaching;

  const steps: PlannedStep[] = [{ kind: 'start', title: 'Before you start' }];
  input.sections.forEach((sec, i) => {
    steps.push({
      kind: 'section',
      title: sec.heading,
      section: i,
      checks: input.checks
        .map((c, k) => (c.section === i + 1 ? k : -1))
        .filter((k) => k >= 0),
    });
    input.examples.forEach((e, k) => {
      if (n > 0 && exampleAt(e.section) === i + 1)
        steps.push({ kind: 'example', title: e.title, example: k });
    });
  });
  if (n === 0)
    input.examples.forEach((e, k) =>
      steps.push({ kind: 'example', title: e.title, example: k })
    );

  const loose = input.checks
    .map((c, k) => (placed(c.section) ? -1 : k))
    .filter((k) => k >= 0);
  if (loose.length)
    steps.push({ kind: 'quiz', title: 'Check yourself', checks: loose });
  steps.push({ kind: 'practice', title: 'Practice' });
  return steps;
}

/** The label a "Next" button shows for a step. */
export function stepLabel(step: PlannedStep): string {
  return step.kind === 'example' ? `Example: ${step.title}` : step.title;
}
