'use client';

import { useRef, useState } from 'react';
import {
  CodeRunner,
  type CodeRunnerHandle,
} from '@/components/code-runner/CodeRunner';
import {
  checkPassed,
  summarizeOutcome,
  type CheckOutcome,
} from '@/lib/code/check-result';
import { recordAttempt } from '@/app/actions/practice';

const STARTER = "void main() {\n  print('Hello');\n}\n";

/** Bare runner + Input box + Check, for development and e2e. */
export function DevRunner({
  exerciseId,
  stdin,
}: {
  exerciseId: string | null;
  stdin: string | null;
}) {
  const handle = useRef<CodeRunnerHandle | null>(null);
  const [input, setInput] = useState(stdin ?? '');
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    const h = handle.current;
    if (!h || !exerciseId) return;
    setBusy(true);
    setOutcome(null);
    setSaved(null);
    const o = await h.runner.check(h.getCode(), exerciseId);
    setOutcome(o);
    if (o.kind !== 'cancelled') {
      const r = await recordAttempt({
        exerciseId,
        passed: checkPassed(o),
        code: h.getCode(),
        summary: summarizeOutcome(o),
      });
      setSaved(r.ok ? `level:${r.level}` : r.error);
    }
    setBusy(false);
  }

  return (
    <div className="flex h-screen flex-col gap-2 p-2">
      <div className="flex items-center gap-2">
        <label className="text-sm" htmlFor="stdin">
          Input
        </label>
        <textarea
          id="stdin"
          className="h-10 flex-1 border border-border bg-transparent p-1 font-mono text-xs"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            handle.current?.runner.setStdin(e.target.value || null);
          }}
          onFocus={() => handle.current?.runner.setStdin(input || null)}
        />
        {exerciseId && (
          <button
            type="button"
            className="border px-3 py-1 text-sm"
            onClick={check}
            disabled={busy}
          >
            Check
          </button>
        )}
      </div>
      {outcome && (
        <pre
          data-testid="check-outcome"
          data-kind={outcome.kind}
          data-passed={String(checkPassed(outcome))}
          className="max-h-40 overflow-auto border p-2 text-xs"
        >
          {JSON.stringify(outcome, null, 2)}
        </pre>
      )}
      {saved && <p data-testid="attempt-saved">{saved}</p>}
      <div className="min-h-0 flex-1">
        <CodeRunner
          initialCode={STARTER}
          handleRef={handle}
          prewarm
          globalShortcuts
        />
      </div>
    </div>
  );
}
