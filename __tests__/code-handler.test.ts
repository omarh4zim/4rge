import { describe, it, expect, vi } from 'vitest';
import {
  handleCode,
  compileHash,
  MAX_SOURCE_BYTES,
  type CodeDeps,
} from '../lib/code/handler';

function deps(over: Partial<CodeDeps> = {}): CodeDeps {
  return {
    userId: vi.fn(async () => 'u1'),
    publicSnippet: vi.fn(async (slug: string) =>
      slug === 'Pub1234567'
        ? { code: 'void main() {}', updatedAt: '2026-10-04T10:00:00Z' }
        : null
    ),
    rateLimit: vi.fn(async () => true),
    cacheGet: vi.fn(async () => null),
    cachePut: vi.fn(async () => {}),
    callService: vi.fn(async () => ({
      ok: true as const,
      data: { result: 'js', deltaDill: 'dd' },
    })),
    ...over,
  };
}

const req = (body: unknown, ip = '1.2.3.4') =>
  new Request('http://x/api/code/test', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('/api/code/* handler', () => {
  it('401 without a session', async () => {
    const d = deps({ userId: async () => null });
    const res = await handleCode('analyze', req({ source: 'x' }), d);
    expect(res.status).toBe(401);
    expect(d.callService).not.toHaveBeenCalled();
  });

  it('400 on invalid JSON or schema', async () => {
    expect((await handleCode('analyze', req('{not json'), deps())).status).toBe(
      400
    );
    expect(
      (await handleCode('complete', req({ source: 'x' }), deps())).status
    ).toBe(400); // offset required
    expect(
      (await handleCode('reload', req({ source: 'x' }), deps())).status
    ).toBe(400); // deltaDill required
  });

  it('413 over 100 KB, before calling the service', async () => {
    const d = deps();
    const res = await handleCode(
      'compile',
      req({ source: 'a'.repeat(MAX_SOURCE_BYTES + 1) }),
      d
    );
    expect(res.status).toBe(413);
    expect(d.callService).not.toHaveBeenCalled();
  });

  it('429 when the per-user limit is spent, keyed by kind + user', async () => {
    const d = deps({ rateLimit: vi.fn(async () => false) });
    const res = await handleCode(
      'reload',
      req({ source: 'x', deltaDill: 'd' }),
      d
    );
    expect(res.status).toBe(429);
    expect(d.rateLimit).toHaveBeenCalledWith('reload', 'user:u1');
    expect(d.callService).not.toHaveBeenCalled();
  });

  it('compile and reload also share one build budget', async () => {
    const d = deps({
      rateLimit: vi.fn(async (kind: string) => kind !== 'build'),
    });
    expect(
      (await handleCode('reload', req({ source: 'x', deltaDill: 'd' }), d))
        .status
    ).toBe(429);
    expect(d.rateLimit).toHaveBeenCalledWith('build', 'user:u1');
    expect((await handleCode('analyze', req({ source: 'x' }), d)).status).toBe(
      200
    );
  });

  it('maps each kind to its allowlisted endpoint', async () => {
    const d = deps();
    await handleCode('analyze', req({ source: 's' }), d);
    await handleCode('format', req({ source: 's', offset: 1 }), d);
    await handleCode('complete', req({ source: 's', offset: 1 }), d);
    await handleCode('document', req({ source: 's', offset: 1 }), d);
    await handleCode('reload', req({ source: 's', deltaDill: 'd' }), d);
    expect(vi.mocked(d.callService).mock.calls.map((c) => c[0])).toEqual([
      'analyze',
      'format',
      'complete',
      'document',
      'compileNewDDCReload',
    ]);
    expect(vi.mocked(d.callService).mock.calls[4][1]).toEqual({
      source: 's',
      deltaDill: 'd',
    });
  });

  it('compile: miss calls the service and stores; hit skips the service', async () => {
    const d = deps();
    const miss = await handleCode(
      'compile',
      req({ source: 'void main() {}' }),
      d
    );
    expect(await miss.json()).toEqual({
      result: 'js',
      deltaDill: 'dd',
      cached: false,
    });
    expect(d.callService).toHaveBeenCalledWith('compileNewDDC', {
      source: 'void main() {}',
    });
    expect(d.cachePut).toHaveBeenCalledWith(
      compileHash('void main() {}'),
      'js',
      'dd'
    );

    const d2 = deps({
      cacheGet: vi.fn(async () => ({ result: 'cached-js', deltaDill: 'cd' })),
    });
    const hit = await handleCode(
      'compile',
      req({ source: 'void main() {}' }),
      d2
    );
    expect(await hit.json()).toEqual({
      result: 'cached-js',
      deltaDill: 'cd',
      cached: true,
    });
    expect(d2.callService).not.toHaveBeenCalled();
  });

  it('cache key changes with the code and is hex SHA-256', () => {
    expect(compileHash('a')).toMatch(/^[0-9a-f]{64}$/);
    expect(compileHash('a')).not.toBe(compileHash('b'));
  });

  it('compile errors come back as 400 with the compiler message; outages as 503', async () => {
    const bad = deps({
      callService: async () => ({
        ok: false as const,
        kind: 'compile' as const,
        message: "main.dart:1:22: Error: Expected ';'",
      }),
    });
    const res = await handleCode('compile', req({ source: 'x' }), bad);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: 'compile',
      message: expect.stringContaining('Expected'),
    });
    expect(bad.cachePut).not.toHaveBeenCalled();

    const down = deps({
      callService: async () => ({
        ok: false as const,
        kind: 'unavailable' as const,
        message: 'x',
      }),
    });
    expect(
      (await handleCode('analyze', req({ source: 'x' }), down)).status
    ).toBe(503);
  });

  describe('anonymous Run of a shared snippet', () => {
    it('compiles a public snippet by slug, limited per IP', async () => {
      const d = deps({ userId: async () => null });
      const res = await handleCode(
        'compile',
        req({ snippetSlug: 'Pub1234567' }, '9.9.9.9'),
        d
      );
      expect(res.status).toBe(200);
      expect(d.rateLimit).toHaveBeenCalledWith('compileAnon', 'ip:9.9.9.9');
      expect(d.callService).toHaveBeenCalledWith('compileNewDDC', {
        source: 'void main() {}',
      });
    });

    it('404 for a slug that is not public', async () => {
      const d = deps({ userId: async () => null });
      expect(
        (await handleCode('compile', req({ snippetSlug: 'Private123' }), d))
          .status
      ).toBe(404);
      expect(d.callService).not.toHaveBeenCalled();
    });

    it('anonymous callers cannot send their own source, or use other endpoints', async () => {
      const d = deps({ userId: async () => null });
      expect(
        (await handleCode('compile', req({ source: 'void main() {}' }), d))
          .status
      ).toBe(401);
      expect(
        (await handleCode('reload', req({ source: 'x', deltaDill: 'd' }), d))
          .status
      ).toBe(401);
      expect(
        (await handleCode('analyze', req({ snippetSlug: 'Pub1234567' }), d))
          .status
      ).toBe(400);
      expect(d.callService).not.toHaveBeenCalled();
    });

    it('429 when the IP budget is spent', async () => {
      const d = deps({
        userId: async () => null,
        rateLimit: async () => false,
      });
      expect(
        (await handleCode('compile', req({ snippetSlug: 'Pub1234567' }), d))
          .status
      ).toBe(429);
    });

    it('409 when the snippet changed since the viewer loaded it', async () => {
      const d = deps({ userId: async () => null });
      const res = await handleCode(
        'compile',
        req({ snippetSlug: 'Pub1234567', version: '2026-10-01T00:00:00Z' }),
        d
      );
      expect(res.status).toBe(409);
      expect(d.callService).not.toHaveBeenCalled();
      const ok = await handleCode(
        'compile',
        req({ snippetSlug: 'Pub1234567', version: '2026-10-04T10:00:00Z' }),
        d
      );
      expect(ok.status).toBe(200);
    });

    it('applies the 100 KB byte cap to shared code too', async () => {
      const d = deps({
        userId: async () => null,
        publicSnippet: async () => ({
          code: 'é'.repeat(60_000),
          updatedAt: 'x',
        }),
      });
      expect(
        (await handleCode('compile', req({ snippetSlug: 'Pub1234567' }), d))
          .status
      ).toBe(413);
    });
  });
});
