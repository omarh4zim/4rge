/**
 * Server-only client for the compile service (doc 13 §1, ADR-003). Only the
 * /api/code/* routes call it; the token never reaches the browser.
 */

export type ServiceEndpoint =
  | 'analyze'
  | 'format'
  | 'complete'
  | 'document'
  | 'compileNewDDC'
  | 'compileNewDDCReload';

export type ServiceResult =
  | { ok: true; data: unknown }
  /** The compiler rejected the source (HTTP 400, plain-text message). */
  | { ok: false; kind: 'compile'; message: string }
  /** Service down, timed out, or misconfigured. */
  | { ok: false; kind: 'unavailable'; message: string };

const TIMEOUT_MS = 15_000;

export async function callCompileService(
  endpoint: ServiceEndpoint,
  body: Record<string, unknown>
): Promise<ServiceResult> {
  const base = process.env.COMPILE_SERVICE_URL;
  const token = process.env.COMPILE_SERVICE_TOKEN;
  if (!base || !token) {
    console.error(
      'compile service: COMPILE_SERVICE_URL or COMPILE_SERVICE_TOKEN missing'
    );
    return {
      ok: false,
      kind: 'unavailable',
      message: 'Compile service not configured',
    };
  }

  let res: Response;
  try {
    res = await fetch(`${base.replace(/\/$/, '')}/api/v3/${endpoint}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-compile-token': token },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (e) {
    console.error(`compile service ${endpoint} failed:`, (e as Error).message);
    return {
      ok: false,
      kind: 'unavailable',
      message: 'Compile service unreachable',
    };
  }

  if (res.status === 400) {
    return { ok: false, kind: 'compile', message: (await res.text()).trim() };
  }
  if (!res.ok) {
    console.error(`compile service ${endpoint}: HTTP ${res.status}`);
    return {
      ok: false,
      kind: 'unavailable',
      message: `Compile service error (${res.status})`,
    };
  }
  return { ok: true, data: await res.json() };
}
