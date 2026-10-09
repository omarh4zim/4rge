import { describe, expect, it } from 'vitest';
import {
  OutlineSchema,
  TopicDraftSchema,
  toGeminiSchema,
  trimToLimits,
} from '@/lib/ai/schemas';

/** Gemini answered both of these with a bare 400 (found with a real key). */
describe('toGeminiSchema', () => {
  const topic = JSON.stringify(toGeminiSchema(TopicDraftSchema));

  it('drops integer bounds outside int32 (zod emits MAX_SAFE_INTEGER)', () => {
    expect(topic).not.toContain('9007199254740991');
    expect(JSON.stringify(toGeminiSchema(OutlineSchema))).not.toContain(
      '9007199254740991'
    );
    // Small bounds stay.
    expect(topic).toContain('"maximum":3');
  });

  it('moves array limits into descriptions', () => {
    expect(topic).not.toMatch(/"(min|max)Items"/);
    expect(topic).toContain('Give at least 1 and at most 8 items.');
    expect(topic).toContain('Give at most 4 items.');
  });
});

describe('trimToLimits', () => {
  it('cuts arrays down to maxItems, including nested ones', () => {
    const check = { question: 'q', choices: ['a', 'b'], answer: 0, why: 'w' };
    const draft = {
      summary: 's',
      sections: [{ heading: 'h', body: 'b', slides: [1] }],
      checks: Array(6).fill(check),
      bridges: [],
      examples: [
        {
          title: 't',
          code: 'c',
          runtime: 'dart',
          origin: 'ai',
          slides: [],
          stdin: '',
          walkthrough: Array(20).fill({ from: 1, to: 1, text: 'x' }),
          predict: { ...check, choices: ['a', 'b', 'c', 'd', 'e'] },
        },
      ],
      exercises: [],
    };
    const out = trimToLimits(draft, TopicDraftSchema) as typeof draft;
    expect(out.checks).toHaveLength(4);
    expect(out.examples[0].walkthrough).toHaveLength(16);
    expect(out.examples[0].predict.choices).toHaveLength(4);
    expect(() => TopicDraftSchema.parse(out)).not.toThrow();
  });

  it('leaves null and short arrays alone', () => {
    const v = { summary: 's', sections: [], checks: [], bridges: [] };
    expect(trimToLimits(v, TopicDraftSchema)).toEqual(v);
  });
});
