'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { PackageOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';

type Result = { lectureId: string; topics: number; problems: string[] };

/**
 * Import lecture packs (.json): whole lectures prepared outside the app in
 * the same shape the AI produces (lib/teach/pack.ts). No AI calls; each lands
 * as a draft to review, verify and publish like any import.
 */
export function PackImport({ classId }: { classId: string }) {
  const router = useRouter();
  const inputId = useId();
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<{ name: string; result: Result }[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function importFiles(files: FileList) {
    setError(null);
    for (const file of Array.from(files)) {
      setBusy(file.name);
      let body: unknown;
      try {
        body = JSON.parse(await file.text());
      } catch {
        setError(`${file.name} isn't valid JSON.`);
        break;
      }
      const res = await fetch(`/api/teach/classes/${classId}/packs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as
        (Result & { message?: string }) | null;
      if (!res.ok || !json?.lectureId) {
        setError(
          `${file.name}: ${json?.message ?? `Import failed (${res.status}).`}`
        );
        break;
      }
      setDone((d) => [...d, { name: file.name, result: json }]);
    }
    setBusy(null);
    router.refresh();
  }

  return (
    <Panel className="mt-6 p-5">
      <h3 className="flex items-center gap-2 text-[22px]">
        <PackageOpen className="size-5 text-straw" aria-hidden="true" />
        Import a lecture pack
      </h3>
      <p className="mt-2 text-[14px] text-muted">
        A prepared lecture as a .json file: topics, examples and exercises
        already written. It arrives as a draft for you to review, verify and
        publish.
      </p>
      <label
        htmlFor={inputId}
        className="mt-4 inline-flex cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-straw"
      >
        <span className="sr-only">Choose lecture pack files</span>
        <input
          id={inputId}
          type="file"
          accept=".json,application/json"
          multiple
          disabled={busy !== null}
          className="text-[14px] file:mr-3 file:cursor-pointer file:rounded-[var(--radius-sm)] file:border file:border-line file:bg-raised file:px-3 file:py-2 file:text-text"
          onChange={(e) => {
            if (e.target.files?.length) void importFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </label>
      {busy && (
        <p role="status" className="mt-3 text-[14px]">
          Importing {busy}… compiling its examples.
        </p>
      )}
      {error && (
        <Notice tone="error" className="mt-3 whitespace-pre-line">
          {error}
        </Notice>
      )}
      {done.length > 0 && (
        <ul className="mt-3 space-y-2 text-[14px]">
          {done.map(({ name, result }) => (
            <li key={result.lectureId}>
              <span className="font-bold">{name}</span>: {result.topics} topics
              imported
              {result.problems.length > 0 && (
                <span className="text-straw">
                  {' '}
                  · {result.problems.length} need a look
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 && !busy && (
        <Button variant="ghost" className="mt-3" onClick={() => setDone([])}>
          Clear
        </Button>
      )}
    </Panel>
  );
}
