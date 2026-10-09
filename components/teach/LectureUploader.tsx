'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { Check, FileText, Loader2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';
import { cn } from '@/lib/utils';
import {
  emptyProgress,
  guessFile,
  runImport,
  type ClassFile,
  type ImportProgress,
  type StepState,
} from './import-pipeline';

type Extra = ClassFile & { lecture: string };

function StepIcon({ state }: { state: StepState }) {
  if (state === 'done')
    return <Check className="size-4 text-temper" aria-label="done" />;
  if (state === 'running')
    return (
      <Loader2
        className="size-4 animate-spin text-ember"
        aria-label="working"
      />
    );
  if (state === 'failed')
    return <X className="size-4 text-danger" aria-label="failed" />;
  return (
    <span
      className="inline-block size-4 rounded-full border border-line"
      aria-label="waiting"
    />
  );
}

export function ProgressList({ p }: { p: ImportProgress }) {
  const rows: [string, StepState][] = [
    ['Upload', p.upload],
    ['Read the slides', p.extract],
    ['Split into topics', p.outline],
  ];
  return (
    <ul className="space-y-1.5 text-[14px]">
      {rows.map(([label, s]) => (
        <li key={label} className="flex items-center gap-2.5">
          <StepIcon state={s} />
          <span className={s === 'waiting' ? 'text-faint' : ''}>{label}</span>
        </li>
      ))}
      {p.topics.map((t) => (
        <li key={t.id} className="flex items-center gap-2.5 pl-6">
          <StepIcon state={t.state} />
          <span className={t.state === 'waiting' ? 'text-faint' : ''}>
            Write “{t.title}”
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Drop lecture PDFs and (optionally) the class code and exercise sheets that
 * go with them. Files starting with a lecture number attach automatically.
 */
export function LectureUploader({
  classId,
  aiReady,
}: {
  classId: string;
  aiReady: boolean;
}) {
  const router = useRouter();
  const pdfInput = useId();
  const extraInput = useId();
  const [pdfs, setPdfs] = useState<File[]>([]);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [progress, setProgress] = useState<Record<string, ImportProgress>>({});
  const [running, setRunning] = useState(false);
  const [drag, setDrag] = useState(false);

  function addFiles(list: FileList | File[]) {
    const all = [...list];
    const lectures = all.filter(
      (f) => /\.pdf$/i.test(f.name) && !/exercise|solution/i.test(f.name)
    );
    const others = all.filter((f) => !lectures.includes(f));
    setPdfs((p) =>
      [...p, ...lectures].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true })
      )
    );
    setExtras((e) => [
      ...e,
      ...others.map((file) => {
        const g = guessFile(file.name);
        const match = lectures.find(
          (l) => guessFile(l.name).number === g.number && g.number !== null
        );
        return { file, kind: g.kind, lecture: match?.name ?? '' };
      }),
    ]);
  }

  async function start() {
    setRunning(true);
    for (const pdf of pdfs) {
      const key = pdf.name;
      setProgress((p) => ({ ...p, [key]: emptyProgress() }));
      const update = (fn: (x: ImportProgress) => ImportProgress) =>
        setProgress((p) => ({ ...p, [key]: fn(p[key] ?? emptyProgress()) }));
      await runImport(
        classId,
        pdf,
        extras.filter((x) => x.lecture === pdf.name),
        update
      );
      router.refresh();
    }
    setRunning(false);
  }

  const started = Object.keys(progress).length > 0;
  return (
    <Panel tone={started ? 'steel' : 'heat'} className="p-5 sm:p-6">
      <h2 className="text-[30px]">Add lectures</h2>
      <p className="mt-1 max-w-2xl text-[15px] text-muted">
        Drop the lecture PDFs (export slides from PowerPoint as PDF). Add the
        class code and exercise sheets too; files that start with the lecture
        number attach to that lecture.
      </p>
      {!aiReady && (
        <Notice tone="warn" className="mt-4">
          AI isn&apos;t set up on this server yet (GEMINI_API_KEY). Slides will
          be read, but topics and exercises can&apos;t be written until it is.
        </Notice>
      )}

      {!started && (
        <label
          htmlFor={pdfInput}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            addFiles(e.dataTransfer.files);
          }}
          className={cn(
            'mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed px-6 py-10 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-straw',
            drag
              ? 'border-ember bg-ember/8'
              : 'border-line-strong hover:border-ember/60'
          )}
        >
          <Upload className="size-7 text-ember" aria-hidden="true" />
          <span className="font-bold">Drop files here, or choose them</span>
          <span className="text-[13.5px] text-muted">
            PDF slides, .dart / .txt class code, exercise PDFs
          </span>
          <input
            id={pdfInput}
            type="file"
            multiple
            accept=".pdf,.dart,.txt,application/pdf,text/plain"
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      )}

      {pdfs.length > 0 && (
        <ul className="mt-5 space-y-3">
          {pdfs.map((pdf) => (
            <li
              key={pdf.name}
              className="rounded-[var(--radius-md)] border border-line bg-[#0a101d] p-3.5"
            >
              <div className="flex items-center gap-3">
                <FileText className="size-5 text-straw" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-bold">
                  {pdf.name}
                </span>
                {!started && (
                  <button
                    type="button"
                    className="text-[13px] text-muted hover:text-text"
                    onClick={() => setPdfs((p) => p.filter((x) => x !== pdf))}
                  >
                    Remove
                  </button>
                )}
              </div>
              {extras.some((x) => x.lecture === pdf.name) && (
                <p className="mt-1.5 pl-8 text-[13px] text-muted">
                  With:{' '}
                  {extras
                    .filter((x) => x.lecture === pdf.name)
                    .map((x) => `${x.file.name} (${x.kind})`)
                    .join(', ')}
                </p>
              )}
              {progress[pdf.name] && (
                <div className="mt-3 pl-8">
                  <ProgressList p={progress[pdf.name]} />
                  {progress[pdf.name].error && (
                    <Notice tone="error" className="mt-2">
                      {progress[pdf.name].error}
                    </Notice>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {extras.length > 0 && !started && (
        <div className="mt-5">
          <p className="text-[14px] font-bold">Class files</p>
          <ul className="mt-2 space-y-2">
            {extras.map((x, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center gap-2 text-[14px]"
              >
                <span className="min-w-0 flex-1 truncate">{x.file.name}</span>
                <label className="sr-only" htmlFor={`${extraInput}-k${i}`}>
                  Kind
                </label>
                <select
                  id={`${extraInput}-k${i}`}
                  value={x.kind}
                  onChange={(e) =>
                    setExtras((all) =>
                      all.map((y, j) =>
                        j === i
                          ? { ...y, kind: e.target.value as Extra['kind'] }
                          : y
                      )
                    )
                  }
                  className="h-9 rounded-[var(--radius-sm)] border border-line bg-raised px-2"
                >
                  <option value="code">Class code</option>
                  <option value="exercise">Exercise sheet</option>
                  <option value="solution">Solution</option>
                  <option value="other">Other</option>
                </select>
                <label className="sr-only" htmlFor={`${extraInput}-l${i}`}>
                  Lecture
                </label>
                <select
                  id={`${extraInput}-l${i}`}
                  value={x.lecture}
                  onChange={(e) =>
                    setExtras((all) =>
                      all.map((y, j) =>
                        j === i ? { ...y, lecture: e.target.value } : y
                      )
                    )
                  }
                  className="h-9 max-w-56 rounded-[var(--radius-sm)] border border-line bg-raised px-2"
                >
                  <option value="">Not attached</option>
                  {pdfs.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pdfs.length > 0 && !started && (
        <Button
          variant="heat"
          size="lg"
          className="mt-6"
          onClick={start}
          pending={running}
        >
          Import {pdfs.length} {pdfs.length === 1 ? 'lecture' : 'lectures'}
        </Button>
      )}
      {started && !running && (
        <Button
          variant="steel"
          className="mt-6"
          onClick={() => {
            setPdfs([]);
            setExtras([]);
            setProgress({});
          }}
        >
          Add more lectures
        </Button>
      )}
    </Panel>
  );
}
