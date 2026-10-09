import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AiError,
  DEFAULT_FALLBACK_MODEL,
  DEFAULT_IMPORT_MODEL,
  DEFAULT_MODEL,
  generateJsonRaw,
  rateLimitWaitMs,
  retryDelay,
} from '@/lib/ai/gemini';

const ok = (text: string) =>
  new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
    { status: 200 }
  );
const status = (code: number, body = '{}') =>
  new Response(body, { status: code });

const call = () =>
  generateJsonRaw({
    system: 's',
    contents: [{ role: 'user', parts: [{ text: 'q' }] }],
  });

describe('gemini client retries', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  const modelsCalled = () =>
    fetchMock.mock.calls.map(
      ([url]) => /models\/([^:]+):/.exec(String(url))![1]
    );

  beforeEach(() => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubEnv('GEMINI_MODEL', '');
    retryDelay.scale = 0;
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('retries a 503 on the same model, then succeeds', async () => {
    fetchMock
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(ok('{}'));
    await expect(call()).resolves.toBe('{}');
    expect(modelsCalled()).toEqual([DEFAULT_MODEL, DEFAULT_MODEL]);
  });

  it('moves to the fallback model when the main one stays overloaded', async () => {
    fetchMock
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(ok('{"a":1}'));
    await expect(call()).resolves.toBe('{"a":1}');
    expect(modelsCalled()).toEqual([
      DEFAULT_MODEL,
      DEFAULT_MODEL,
      DEFAULT_FALLBACK_MODEL,
    ]);
  });

  it('a 429 goes straight to the fallback; if that is limited too, it is a quota error', async () => {
    fetchMock.mockResolvedValue(status(429));
    const err = await call().catch((e) => e);
    expect(err).toBeInstanceOf(AiError);
    expect(err.kind).toBe('quota');
    expect(modelsCalled()).toEqual([DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL]);
  });

  it('waits out a short per-minute 429, then retries the same model', async () => {
    const limited = JSON.stringify({
      error: {
        code: 429,
        message: 'Quota exceeded. Please retry in 20.8s.',
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.RetryInfo',
            retryDelay: '20s',
          },
        ],
      },
    });
    fetchMock
      .mockResolvedValueOnce(status(429, limited))
      .mockResolvedValueOnce(ok('{}'));
    await expect(call()).resolves.toBe('{}');
    expect(modelsCalled()).toEqual([DEFAULT_MODEL, DEFAULT_MODEL]);
  });

  it('a 429 that wants a long wait (daily quota) moves on instead', async () => {
    fetchMock
      .mockResolvedValueOnce(status(429, '{"message":"retry in 3600s"}'))
      .mockResolvedValueOnce(ok('{}'));
    await expect(call()).resolves.toBe('{}');
    expect(modelsCalled()).toEqual([DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL]);
  });

  it('a daily-quota 429 is not waited out and says it is used up for today', async () => {
    const daily = JSON.stringify({
      error: {
        code: 429,
        details: [
          {
            '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
            violations: [
              {
                quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier',
              },
            ],
          },
          {
            '@type': 'type.googleapis.com/google.rpc.RetryInfo',
            retryDelay: '20s',
          },
        ],
      },
    });
    fetchMock.mockImplementation(async () => status(429, daily));
    const err = await call().catch((e) => e);
    expect(err.kind).toBe('daily');
    expect(err.message).toMatch(/allowance is used up/);
    expect(modelsCalled()).toEqual([DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL]);
  });

  it('reads the wait from RetryInfo or the message', () => {
    expect(rateLimitWaitMs('{"retryDelay": "20s"}')).toBe(20_000);
    expect(rateLimitWaitMs('Please retry in 20.844140807s.')).toBe(20_845);
    expect(rateLimitWaitMs('{}')).toBeNull();
  });

  it('import calls use the import model and fall back to the chat model', async () => {
    fetchMock.mockResolvedValue(status(503));
    await generateJsonRaw({
      system: 's',
      contents: [{ role: 'user', parts: [{ text: 'q' }] }],
      tier: 'import',
    }).catch(() => {});
    expect(modelsCalled()).toEqual([
      DEFAULT_IMPORT_MODEL,
      DEFAULT_IMPORT_MODEL,
      DEFAULT_MODEL,
      DEFAULT_MODEL,
    ]);
  });

  it('retries a dropped connection', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(ok('{}'));
    await expect(call()).resolves.toBe('{}');
  });

  it('does not retry a bad request', async () => {
    fetchMock.mockResolvedValue(status(400, '{"error":"bad"}'));
    const err = await call().catch((e) => e);
    expect(err.kind).toBe('upstream');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives up with a plain message after every model is overloaded', async () => {
    fetchMock.mockResolvedValue(status(503));
    const err = await call().catch((e) => e);
    expect(err.message).toBe(
      'The AI is overloaded right now. Try again in a minute.'
    );
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('GEMINI_FALLBACK_MODEL="" turns the fallback off', async () => {
    vi.stubEnv('GEMINI_FALLBACK_MODEL', '');
    fetchMock.mockResolvedValue(status(503));
    await call().catch(() => {});
    expect(modelsCalled()).toEqual([DEFAULT_MODEL, DEFAULT_MODEL]);
  });
});
