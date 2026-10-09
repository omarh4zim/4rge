/**
 * Server-only client for the DartPad backend (docs/01-architecture.md §Runner).
 * Defaults to Google's public instance; COMPILE_SERVICE_URL can point at a
 * self-hosted dart_services later. COMPILE_SERVICE_TOKEN is only sent when set.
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

export const DEFAULT_COMPILE_URL = 'https://stable.api.dartpad.dev';
// Compiles of Flutter programs (plus checks) can take several seconds on a
// busy public instance; editor helpers should stay snappy.
const TIMEOUT_MS: Record<ServiceEndpoint, number> = {
  analyze: 15_000,
  format: 10_000,
  complete: 8_000,
  document: 8_000,
  compileNewDDC: 35_000,
  compileNewDDCReload: 35_000,
};

async function once(
  endpoint: ServiceEndpoint,
  body: Record<string, unknown>
): Promise<ServiceResult> {
  const base = process.env.COMPILE_SERVICE_URL || DEFAULT_COMPILE_URL;
  const token = process.env.COMPILE_SERVICE_TOKEN;

  let res: Response;
  try {
    res = await fetch(`${base.replace(/\/$/, '')}/api/v3/${endpoint}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { 'x-compile-token': token } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS[endpoint]),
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

/**
 * One call, retried once after a short pause when the backend is unreachable
 * or errors (a shared public instance has blips). Compile errors are final.
 */
export async function callCompileService(
  endpoint: ServiceEndpoint,
  body: Record<string, unknown>
): Promise<ServiceResult> {
  const first = await once(endpoint, body);
  if (first.ok || first.kind === 'compile') return first;
  await new Promise((r) => setTimeout(r, 900));
  return once(endpoint, body);
}
