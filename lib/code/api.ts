/** Browser client for /api/code/* (docs/01-architecture.md §Runner). */

export type CodeApiError = {
  ok: false;
  status: number;
  error:
    | 'compile'
    | 'unauthorized'
    | 'rate_limited'
    | 'too_large'
    | 'unavailable'
    | 'not_found'
    | 'no_checks'
    | 'bad_request'
    | 'network';
  message: string;
  /** Check compile errors caused by the task's names (lib/code/check.ts). */
  inChecks?: boolean;
};
export type CodeApiResult<T> = { ok: true; data: T } | CodeApiError;

export type CompileResult = {
  result: string;
  deltaDill: string | null;
};
export type CheckCompileResult = {
  result: string;
  nonce: string;
  isFlutter: boolean;
  studentLines: number;
};
export type AnalysisIssue = {
  kind: 'error' | 'warning' | 'info';
  message: string;
  correction?: string | null;
  location: {
    charStart: number;
    charLength: number;
    line: number;
    column: number;
  };
};
export type AnalyzeResult = { issues: AnalysisIssue[]; imports: string[] };
export type FormatResult = { source: string; offset?: number | null };
export type CompleteResult = {
  replacementOffset: number;
  replacementLength: number;
  suggestions: {
    kind: string;
    relevance: number;
    completion: string;
    deprecated: boolean;
    selectionOffset: number;
    displayText?: string | null;
    returnType?: string | null;
    elementKind?: string | null;
    elementParameters?: string | null;
  }[];
};
export type DocumentResult = {
  dartdoc?: string | null;
  elementKind?: string | null;
  elementDescription?: string | null;
  containingLibraryName?: string | null;
  deprecated?: boolean | null;
  propagatedType?: string | null;
};

async function call<T>(
  path: string,
  body: unknown,
  signal?: AbortSignal
): Promise<CodeApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`/api/code/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    return {
      ok: false,
      status: 0,
      error: 'network',
      message: "Couldn't reach the server. Check your connection.",
    };
  }
  const json = (await res.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (res.ok) return { ok: true, data: json as T };
  return {
    ok: false,
    status: res.status,
    error: ((json?.error as string) ?? 'unavailable') as CodeApiError['error'],
    message: (json?.message as string) ?? `Request failed (${res.status})`,
    inChecks: json?.inChecks === true,
  };
}

export const codeApi = {
  compile: (source: string, stdin?: string | null) =>
    call<CompileResult>('compile', { source, stdin: stdin ?? null }),
  check: (exerciseId: string, source: string) =>
    call<CheckCompileResult>('check', { exerciseId, source }),
  reload: (source: string, deltaDill: string, stdin?: string | null) =>
    call<CompileResult>('reload', { source, deltaDill, stdin: stdin ?? null }),
  analyze: (source: string, signal?: AbortSignal) =>
    call<AnalyzeResult>('analyze', { source }, signal),
  format: (source: string, offset: number) =>
    call<FormatResult>('format', { source, offset }),
  complete: (source: string, offset: number, signal?: AbortSignal) =>
    call<CompleteResult>('complete', { source, offset }, signal),
  document: (source: string, offset: number, signal?: AbortSignal) =>
    call<DocumentResult>('document', { source, offset }, signal),
};
