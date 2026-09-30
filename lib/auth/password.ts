/**
 * Password strength (doc 11): ≥10 characters and a zxcvbn score ≥ 3, which
 * also rejects common passwords (zxcvbn's dictionaries). Used by the strength
 * meter in the browser and re-checked in the server actions. The dictionaries
 * are large, so they load lazily on first use.
 */

export const MIN_PASSWORD_LENGTH = 10;
export const MIN_PASSWORD_SCORE = 3;

export type Strength = {
  score: 0 | 1 | 2 | 3 | 4;
  warning: string | null;
  suggestions: string[];
};

type Checker = import('@zxcvbn-ts/core').ZxcvbnFactory;
let ready: Promise<Checker> | null = null;

function load(): Promise<Checker> {
  ready ??= (async () => {
    const [core, common, en] = await Promise.all([
      import('@zxcvbn-ts/core'),
      import('@zxcvbn-ts/language-common'),
      import('@zxcvbn-ts/language-en'),
    ]);
    return new core.ZxcvbnFactory({
      translations: en.translations,
      graphs: common.adjacencyGraphs,
      dictionary: {
        ...common.dictionary,
        ...en.dictionary,
        userInputs: ['4rge', 'forge', 'flutter', 'dart'],
      },
    });
  })();
  return ready;
}

export async function passwordStrength(
  password: string,
  userInputs: string[] = []
): Promise<Strength> {
  const checker = await load();
  const r = checker.check(password, userInputs.filter(Boolean));
  return {
    score: r.score,
    warning: r.feedback.warning || null,
    suggestions: r.feedback.suggestions,
  };
}

/** Plain-language problem with a password, or null if it's strong enough. */
export async function passwordProblem(
  password: string,
  userInputs: string[] = []
): Promise<string | null> {
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > 72) return 'Use at most 72 characters.';
  const s = await passwordStrength(password, userInputs);
  if (s.score < MIN_PASSWORD_SCORE) {
    return s.warning
      ? `Too easy to guess: ${s.warning}`
      : 'Too easy to guess. Add another word or two.';
  }
  return null;
}
