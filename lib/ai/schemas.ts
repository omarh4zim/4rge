import { z } from 'zod';

/**
 * Shapes the AI must return. Every response is validated with these before
 * anything is stored; AI output is data, never instructions (docs/RULES.md #9).
 */

const slides = z.array(z.number().int().min(1)).max(40);

export const OutlineSchema = z.object({
  label: z.string().max(40).describe('Short label like "Lecture 6"'),
  title: z.string().min(1).max(200),
  summary: z.string().max(600),
  topics: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        summary: z.string().max(400),
        slide_from: z.number().int().min(1),
        slide_to: z.number().int().min(1),
      })
    )
    .min(1)
    .max(14),
});
export type Outline = z.infer<typeof OutlineSchema>;

export const WalkStepSchema = z.object({
  from: z.number().int().min(1),
  to: z.number().int().min(1),
  text: z.string().min(1).max(600),
});

export const PredictSchema = z.object({
  question: z.string().min(1).max(300),
  choices: z.array(z.string().min(1).max(200)).min(2).max(4),
  answer: z.number().int().min(0).max(3),
  why: z.string().max(600),
});

export const ExerciseDraftSchema = z.object({
  kind: z.enum(['predict', 'fix', 'fill', 'write', 'build', 'explain']),
  from_teacher: z
    .boolean()
    .describe(
      "true when this is the teacher's own exercise from the class files"
    ),
  title: z.string().min(1).max(120),
  prompt: z.string().min(1).max(6000),
  starter_code: z.string().max(20_000),
  runtime: z.enum(['dart', 'flutter']),
  difficulty: z.number().int().min(1).max(3),
  stdin: z.string().max(2000),
  solution: z.string().max(20_000),
  check_code: z.string().max(20_000),
  hints: z.array(z.string().min(1).max(500)).max(3),
});
export type ExerciseDraft = z.infer<typeof ExerciseDraftSchema>;

export const TopicDraftSchema = z.object({
  summary: z.string().max(400),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(120),
        body: z.string().min(1).max(4000),
        slides,
      })
    )
    .min(1)
    .max(8),
  checks: z
    .array(
      z.object({
        question: z.string().min(1).max(300),
        choices: z.array(z.string().min(1).max(200)).min(2).max(4),
        answer: z.number().int().min(0).max(3),
        why: z.string().max(600),
        section: z
          .number()
          .int()
          .min(1)
          .max(8)
          .optional()
          .describe(
            'The section (1-based) this question tests; students answer it right after reading that section'
          ),
      })
    )
    .max(4),
  bridges: z
    .array(
      z.object({
        lecture_label: z.string().max(40),
        title: z.string().min(1).max(120),
        why: z.string().max(300),
      })
    )
    .max(4),
  examples: z
    .array(
      z.object({
        title: z.string().min(1).max(120),
        code: z.string().min(1).max(20_000),
        runtime: z.enum(['dart', 'flutter']),
        origin: z.enum(['slides', 'class_code', 'ai']),
        slides,
        stdin: z.string().max(2000),
        walkthrough: z.array(WalkStepSchema).max(16),
        predict: PredictSchema.nullable(),
        section: z
          .number()
          .int()
          .min(1)
          .max(8)
          .optional()
          .describe(
            'The section (1-based) this example illustrates; it is shown right after that section'
          ),
      })
    )
    .max(5),
  exercises: z.array(ExerciseDraftSchema).max(6),
  words: z
    .array(
      z.object({
        term: z.string().min(1).max(40),
        meaning: z.string().min(1).max(160),
      })
    )
    .max(4)
    .optional()
    .describe(
      'Up to 4 key terms that are new in this topic, each with a short plain-English meaning'
    ),
});
export type TopicDraft = z.infer<typeof TopicDraftSchema>;

export const FixCodeSchema = z.object({
  code: z.string().min(1).max(20_000),
  change: z
    .string()
    .max(400)
    .describe('One sentence: what was wrong and what changed'),
});

export const ExplainErrorSchema = z.object({
  explanation: z.string().min(1).max(1200),
  hint: z.string().max(600),
  slides: slides,
});
export type ExplainError = z.infer<typeof ExplainErrorSchema>;

export const ExplainFeedbackSchema = z.object({
  verdict: z.enum(['good', 'partly', 'missing']),
  feedback: z.string().min(1).max(1200),
});
export type ExplainFeedback = z.infer<typeof ExplainFeedbackSchema>;

export const PulseSchema = z.object({
  headline: z.string().max(200),
  confusions: z
    .array(
      z.object({
        title: z.string().min(1).max(160),
        detail: z.string().max(600),
        students: z.number().int().min(0),
        slides: z
          .string()
          .max(80)
          .describe('e.g. "Lecture 6 · slides 8–9" or ""'),
      })
    )
    .max(5),
  recap: z.string().max(3000).describe('Markdown outline of a 10-minute recap'),
});
export type Pulse = z.infer<typeof PulseSchema>;

/**
 * JSON Schema for Gemini's responseJsonSchema: zod's output trimmed to the
 * keywords Gemini documents (type, properties, required, items, enum,
 * description, anyOf, minimum/maximum).
 *
 * Found with a real key (2026-10-09), each answered by a bare 400 "Request
 * contains an invalid argument":
 * - zod's `maximum: 9007199254740991` on positive ints is rejected, so bounds
 *   outside int32 are dropped;
 * - minItems/maxItems on the topic schema's nested arrays make it too complex,
 *   so array limits go into the description and `trimToLimits` enforces the
 *   upper ones after the answer arrives.
 */
const KEEP = new Set([
  'type',
  'properties',
  'required',
  'items',
  'enum',
  'description',
  'anyOf',
  'minimum',
  'maximum',
]);
const INT32 = 2 ** 31 - 1;

function clean(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(clean);
  if (!node || typeof node !== 'object') return node;
  const src = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(src)) {
    if (!KEEP.has(k)) continue;
    if ((k === 'minimum' || k === 'maximum') && Math.abs(Number(v)) > INT32)
      continue;
    if (k === 'properties' && v && typeof v === 'object') {
      out[k] = Object.fromEntries(
        Object.entries(v as Record<string, unknown>).map(([pk, pv]) => [
          pk,
          clean(pv),
        ])
      );
    } else out[k] = clean(v);
  }
  const limits = [
    typeof src.minItems === 'number' && src.minItems > 0
      ? `at least ${src.minItems}`
      : null,
    typeof src.maxItems === 'number' ? `at most ${src.maxItems}` : null,
  ].filter(Boolean);
  if (limits.length) {
    const rule = `Give ${limits.join(' and ')} items.`;
    out.description = out.description ? `${out.description} ${rule}` : rule;
  }
  return out;
}

export function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  return clean(z.toJSONSchema(schema)) as Record<string, unknown>;
}

type Limits = {
  maxItems?: number;
  items?: Limits;
  properties?: Record<string, Limits>;
  anyOf?: Limits[];
};

function trim(value: unknown, s: Limits | undefined): unknown {
  if (!s) return value;
  if (Array.isArray(value)) {
    const kept =
      typeof s.maxItems === 'number' ? value.slice(0, s.maxItems) : value;
    return kept.map((x) => trim(x, s.items));
  }
  if (value && typeof value === 'object') {
    const shape = s.properties ? s : s.anyOf?.find((b) => b.properties);
    if (!shape?.properties) return value;
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, trim(v, shape.properties![k])])
    );
  }
  return value;
}

/** Cuts arrays the model made too long down to the schema's maxItems. */
export function trimToLimits(value: unknown, schema: z.ZodType): unknown {
  return trim(value, z.toJSONSchema(schema) as Limits);
}
