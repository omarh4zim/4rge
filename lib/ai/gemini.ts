import 'server-only';

/**
 * Minimal Gemini REST client (generateContent / streamGenerateContent).
 * Server only: the key never reaches the browser. Paid tier, so prompts and
 * student questions are not used for training (docs/00-vision.md §5).
 * No temperature/top_p: recent models ignore or reject them.
 */

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const DEFAULT_MODEL = 'gemini-3.8-flash';

export type Part =
  { text: string } | { inlineData: { mimeType: string; data: string } };
export type Content = { role: 'user' | 'model'; parts: Part[] };

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind: 'config' | 'quota' | 'blocked' | 'upstream' | 'format'
  ) {
    super(message);
  }
}

function config() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError('GEMINI_API_KEY is not set', 'config');
  return { key, model: process.env.GEMINI_MODEL || DEFAULT_MODEL };
}

type GenerateBody = {
  systemInstruction?: { parts: Part[] };
  contents: Content[];
  generationConfig?: Record<string, unknown>;
};

async function post(
  path: string,
  body: GenerateBody,
  signal?: AbortSignal
): Promise<Response> {
  const { key, model } = config();
  const res = await fetch(`${BASE}/models/${model}:${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(110_000),
    cache: 'no-store',
  });
  if (res.ok) return res;
  const text = await res.text().catch(() => '');
  console.error(`gemini ${path}: HTTP ${res.status} ${text.slice(0, 500)}`);
  if (res.status === 429)
    throw new AiError(
      'The AI is busy right now. Try again in a minute.',
      'quota'
    );
  if (res.status === 400 && /schema/i.test(text))
    throw new AiError(text.slice(0, 300), 'format');
  throw new AiError('The AI service had a problem. Try again.', 'upstream');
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
}): Promise<string> {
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
    res = await post('generateContent', body);
  } catch (e) {
    // Older/other models may not accept responseJsonSchema: retry with the
    // schema only described in the prompt (we validate with zod anyway).
    if (e instanceof AiError && e.kind === 'format' && opts.schema) {
      delete (body.generationConfig as Record<string, unknown>)
        .responseJsonSchema;
      res = await post('generateContent', body);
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
