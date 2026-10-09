import 'server-only';
import type { z } from 'zod';
import { fakeJson, fakeStream, type FakeTask } from './fake';
import { AiError, generateJsonRaw, streamTextRaw, type Part } from './gemini';
import { toGeminiSchema, trimToLimits } from './schemas';

/** Turning lectures into lessons uses the stronger model (gemini.ts). */
const IMPORT_TASKS: ReadonlySet<FakeTask> = new Set([
  'outline',
  'topic',
  'fix',
]);

export { AiError } from './gemini';

/**
 * The one entry point for AI calls. AI_FAKE=1 (tests, e2e) answers with a
 * deterministic fake so nothing leaves the machine and runs are repeatable.
 */
export function aiEnabled(): boolean {
  return process.env.AI_FAKE === '1' || Boolean(process.env.GEMINI_API_KEY);
}

export async function generateJson<T extends z.ZodType>(opts: {
  task: FakeTask;
  schema: T;
  system: string;
  user: string;
  attachments?: Part[];
  maxOutputTokens?: number;
}): Promise<z.infer<T>> {
  if (process.env.AI_FAKE === '1') {
    return opts.schema.parse(fakeJson(opts.task, opts.user));
  }
  const contents = [
    {
      role: 'user' as const,
      parts: [...(opts.attachments ?? []), { text: opts.user }],
    },
  ];
  const schema = toGeminiSchema(opts.schema);
  let lastError: unknown = null;
  // One retry when the JSON doesn't validate: models occasionally truncate.
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await generateJsonRaw({
      system: opts.system,
      contents,
      schema,
      maxOutputTokens: opts.maxOutputTokens,
      tier: IMPORT_TASKS.has(opts.task) ? 'import' : 'chat',
    });
    try {
      return opts.schema.parse(
        trimToLimits(JSON.parse(stripFence(raw)), opts.schema)
      );
    } catch (e) {
      lastError = e;
      console.error(`ai ${opts.task}: invalid JSON (attempt ${attempt + 1})`);
    }
  }
  console.error(lastError);
  throw new AiError("The AI's answer was incomplete. Try again.", 'format');
}

export async function* streamText(opts: {
  system: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  if (process.env.AI_FAKE === '1') {
    yield* fakeStream(opts.history.at(-1)?.content ?? '');
    return;
  }
  yield* streamTextRaw({
    system: opts.system,
    contents: opts.history.map((m) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.content }],
    })),
    signal: opts.signal,
  });
}

function stripFence(s: string): string {
  const t = s.trim();
  const m = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(t);
  return m ? m[1] : t;
}
