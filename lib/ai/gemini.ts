import 'server-only';

/**
 * Minimal Gemini REST client (generateContent / streamGenerateContent).
 * Server only: the key never reaches the browser. Paid tier, so prompts and
 * student questions are not used for training (docs/00-vision.md §5).
 * No temperature/top_p: recent models ignore or reject them.
 */

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
/**
 * Two tiers. "chat" (tutor, error explanations, feedback, pulse) runs on a
 * fast, cheap model: in a side-by-side on the tutor prompt (2026-10-09)
 * gemini-3.5-flash-lite answered in ~1 s, refused solutions, cited the right
 * slides and used no thinking tokens. "import" (turning lecture PDFs into
 * lessons) is rare and quality-sensitive, so it gets the stronger model.
 */
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_IMPORT_MODEL = 'gemini-3.8-flash';
export type Tier = 'chat' | 'import';

export type Part =
  { text: string } | { inlineData: { mimeType: string; data: string } };
export type Content = { role: 'user' | 'model'; parts: Part[] };

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind:
      'config' | 'quota' | 'daily' | 'blocked' | 'upstream' | 'format'
  ) {
    super(message);
  }
}

/** Used when the chat model stays overloaded (503) or rate-limited (429). */
export const DEFAULT_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function config(tier: Tier) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError('GEMINI_API_KEY is not set', 'config');
  const chat = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const fallback = process.env.GEMINI_FALLBACK_MODEL ?? DEFAULT_FALLBACK_MODEL;
  // An overloaded import model falls back to the chat model.
  const chain =
    tier === 'import'
      ? [process.env.GEMINI_IMPORT_MODEL || DEFAULT_IMPORT_MODEL, chat]
      : [chat, fallback];
  return { key, models: [...new Set(chain.filter(Boolean))] };
}

type GenerateBody = {
  systemInstruction?: { parts: Part[] };
  contents: Content[];
  generationConfig?: Record<string, unknown>;
};

/** Overloaded or flaky upstream: worth another try. */
const RETRYABLE = new Set([500, 502, 503, 504]);
const TRIES_PER_MODEL = 2;
/** A 429 that asks for a short wait (per-minute limits) is waited out. */
const MAX_RATE_LIMIT_WAIT_MS = 35_000;
/** `scale` lets tests run without real waits. */
export const retryDelay = { ms: 1500, scale: 1 };

const pause = (ms: number) =>
  new Promise((r) => setTimeout(r, ms * retryDelay.scale));

/** Google's "Please retry in 20.8s" (RetryInfo), in ms; null when absent. */
export function rateLimitWaitMs(body: string): number | null {
  const m =
    /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body) ??
    /retry in (\d+(?:\.\d+)?)s/i.exec(body);
  return m ? Math.ceil(Number(m[1]) * 1000) : null;
}

/** The UI adds when it comes back, in the student's own time (lib/ai/reset.ts). */
export const DAILY_QUOTA_MESSAGE =
  "Today's free AI allowance is used up. Checks, hints and practice still work.";

/** A daily cap (free tier, resets at midnight Pacific), not a per-minute one. */
export function isDailyQuota(body: string): boolean {
  return /PerDay/i.test(body);
}

/**
 * POST to the main model; on 5xx or a dropped connection retry once after a
 * short pause, then move to the fallback model. A 429 that asks for a short
 * wait (per-minute limits, e.g. the free tier's 5/min) is waited out once;
 * otherwise it moves to the fallback (quotas are per model). Nothing has been
 * streamed yet when this retries, so it is safe for streaming calls too.
 */
async function post(
  path: string,
  body: GenerateBody,
  tier: Tier,
  signal?: AbortSignal
): Promise<Response> {
  const { key, models } = config(tier);
  let last: { status: number; text: string } | null = null;
  for (const model of models) {
    for (let attempt = 1; attempt <= TRIES_PER_MODEL; attempt++) {
      let res: Response;
      try {
        res = await fetch(`${BASE}/models/${model}:${path}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': key,
          },
          body: JSON.stringify(body),
          signal: signal ?? AbortSignal.timeout(110_000),
          cache: 'no-store',
        });
      } catch (e) {
        // A timeout or the caller aborting is final; a dropped socket isn't.
        if (signal?.aborted || (e as Error).name === 'TimeoutError') throw e;
        console.error(`gemini ${model} ${path}: ${String(e).slice(0, 200)}`);
        last = { status: 0, text: String(e) };
        if (attempt < TRIES_PER_MODEL) await pause(retryDelay.ms * attempt);
        continue;
      }
      if (res.ok) return res;
      const text = await res.text().catch(() => '');
      console.error(
        `gemini ${model} ${path}: HTTP ${res.status} ${text.slice(0, 500)}`
      );
      last = { status: res.status, text };
      if (res.status === 429) {
        const wait = rateLimitWaitMs(text);
        if (
          attempt < TRIES_PER_MODEL &&
          wait !== null &&
          wait <= MAX_RATE_LIMIT_WAIT_MS &&
          !isDailyQuota(text)
        ) {
          await pause(wait + 500);
          continue;
        }
        break;
      }
      if (!RETRYABLE.has(res.status)) {
        if (res.status === 400 && /schema/i.test(text))
          throw new AiError(text.slice(0, 300), 'format');
        throw new AiError(
          'The AI service had a problem. Try again.',
          'upstream'
        );
      }
      if (attempt < TRIES_PER_MODEL) await pause(retryDelay.ms * attempt);
    }
  }
  if (last?.status === 429)
    throw isDailyQuota(last.text)
      ? new AiError(DAILY_QUOTA_MESSAGE, 'daily')
      : new AiError(
          'The AI is busy right now. Try again in a minute.',
          'quota'
        );
  throw new AiError(
    'The AI is overloaded right now. Try again in a minute.',
    'upstream'
  );
}

type Candidate = {
  content?: { parts?: { text?: string; thought?: boolean }[] };
  finishReason?: string;
};

function textOf(json: {
  candidates?: Candidate[];
  promptFeedback?: { blockReason?: string };
}) {
  if (json.promptFeedback?.blockReason)
    throw new AiError("The AI couldn't answer that request.", 'blocked');
  const parts = json.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('');
}

/** One request that must return JSON matching `schema` (a JSON Schema object). */
export async function generateJsonRaw(opts: {
  system: string;
  contents: Content[];
  schema?: Record<string, unknown>;
  maxOutputTokens?: number;
  tier?: Tier;
}): Promise<string> {
  const tier = opts.tier ?? 'chat';
  const body: GenerateBody = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: opts.contents,
    generationConfig: {
      responseMimeType: 'application/json',
      ...(opts.schema ? { responseJsonSchema: opts.schema } : {}),
      maxOutputTokens: opts.maxOutputTokens ?? 16_384,
    },
  };
  let res: Response;
  try {
    res = await post('generateContent', body, tier);
  } catch (e) {
    // Older/other models may not accept responseJsonSchema: retry with the
    // schema only described in the prompt (we validate with zod anyway).
    if (e instanceof AiError && e.kind === 'format' && opts.schema) {
      delete (body.generationConfig as Record<string, unknown>)
        .responseJsonSchema;
      res = await post('generateContent', body, tier);
    } else throw e;
  }
  return textOf(await res.json());
}

/** Streams plain text (tutor). Yields text chunks as they arrive. */
export async function* streamTextRaw(opts: {
  system: string;
  contents: Content[];
  maxOutputTokens?: number;
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  const res = await post(
    'streamGenerateContent?alt=sse',
    {
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: opts.contents,
      generationConfig: { maxOutputTokens: opts.maxOutputTokens ?? 2048 },
    },
    'chat',
    opts.signal
  );
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;
      try {
        const chunk = textOf(JSON.parse(data));
        if (chunk) yield chunk;
      } catch (e) {
        if (e instanceof AiError) throw e;
      }
    }
  }
}
