'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { deleteExam, saveExam } from '@/app/actions/teach';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Chip, Panel } from '@/components/ui/panel';
import { EmptyState, Notice } from '@/components/ui/states';

type Lecture = { id: string; label: string; title: string; published: boolean };
type Exam = {
  id: string;
  title: string;
  examDate: string | null;
  lectureIds: string[];
  questionCount: number;
  published: boolean;
  runs: number;
  average: number | null;
};

function ExamForm({
  classId,
  lectures,
  exam,
  onDone,
}: {
  classId: string;
  lectures: Lecture[];
  exam?: Exam;
  onDone: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(exam?.title ?? '');
  const [date, setDate] = useState(exam?.examDate ?? '');
  const [ids, setIds] = useState<string[]>(exam?.lectureIds ?? []);
  const [count, setCount] = useState(exam?.questionCount ?? 12);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = (publish: boolean) =>
    start(async () => {
      const r = await saveExam({
        classId,
        examId: exam?.id,
        title,
        examDate: date || null,
        lectureIds: ids,
        questionCount: count,
        publish,
      });
      if (!r.ok) return setError(r.error);
      router.refresh();
      onDone();
    });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_180px_140px]">
        <Field label="Name" htmlFor="exam-title">
          <Input
            id="exam-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Exam 2"
          />
        </Field>
        <Field label="Exam date" htmlFor="exam-date">
          <Input
            id="exam-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Questions" htmlFor="exam-count">
          <Input
            id="exam-count"
            type="number"
            min={3}
            max={40}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
        </Field>
      </div>
      <fieldset>
        <legend className="text-[14px] font-bold">Lectures it covers</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {lectures.map((l) => {
            const on = ids.includes(l.id);
            return (
              <label
                key={l.id}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-[14px] ${on ? 'border-ember/60 bg-ember/10' : 'border-line hover:border-line-strong'}`}
              >
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--color-ember)]"
                  checked={on}
                  onChange={() =>
                    setIds((x) =>
                      on ? x.filter((y) => y !== l.id) : [...x, l.id]
                    )
                  }
                />
                {l.label}: {l.title}
                {!l.published && (
                  <span className="text-[12px] text-straw">(draft)</span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button variant="heat" pending={pending} onClick={() => submit(true)}>
          Save and publish
        </Button>
        <Button
          variant="steel"
          disabled={pending}
          onClick={() => submit(false)}
        >
          Save as draft
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function ExamEditor({
  classId,
  lectures,
  exams,
}: {
  classId: string;
  lectures: Lecture[];
  exams: Exam[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | 'new' | null>(
    exams.length === 0 ? null : null
  );
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      {exams.length === 0 && editing !== 'new' && (
        <EmptyState
          title="No exam sets yet"
          action={
            <Button variant="heat" onClick={() => setEditing('new')}>
              <Plus aria-hidden="true" /> New exam set
            </Button>
          }
        >
          {lectures.length === 0
            ? 'Upload lectures first; exam sets draw from their exercises.'
            : 'Create one before your next exam.'}
        </EmptyState>
      )}
      {exams.map((e) =>
        editing === e.id ? (
          <Panel key={e.id} className="p-5">
            <ExamForm
              classId={classId}
              lectures={lectures}
              exam={e}
              onDone={() => setEditing(null)}
            />
          </Panel>
        ) : (
          <Panel
            key={e.id}
            className="flex flex-wrap items-center gap-x-5 gap-y-2 p-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[26px]">{e.title}</h3>
                <Chip tone={e.published ? 'temper' : 'straw'}>
                  {e.published ? 'Published' : 'Draft'}
                </Chip>
              </div>
              <p className="text-[14px] text-muted">
                {e.examDate
                  ? new Date(e.examDate + 'T00:00:00').toLocaleDateString(
                      'en-GB',
                      { weekday: 'long', day: 'numeric', month: 'long' }
                    )
                  : 'No date'}
                , {e.questionCount} questions from {e.lectureIds.length}{' '}
                {e.lectureIds.length === 1 ? 'lecture' : 'lectures'}
              </p>
              <p className="text-[14px] text-muted">
                {e.runs === 0
                  ? 'Nobody has practised it yet.'
                  : `${e.runs} practice runs, ${Math.round((e.average ?? 0) * 100)}% right on average.`}
              </p>
            </div>
            <Button variant="steel" onClick={() => setEditing(e.id)}>
              Edit
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${e.title}`}
              pending={pending}
              onClick={() => {
                if (confirm(`Delete ${e.title}?`))
                  start(async () => {
                    await deleteExam(e.id, classId);
                    router.refresh();
                  });
              }}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </Panel>
        )
      )}
      {editing === 'new' ? (
        <Panel tone="heat" className="p-5">
          <ExamForm
            classId={classId}
            lectures={lectures}
            onDone={() => setEditing(null)}
          />
        </Panel>
      ) : (
        exams.length > 0 && (
          <Button variant="steel" onClick={() => setEditing('new')}>
            <Plus aria-hidden="true" /> New exam set
          </Button>
        )
      )}
    </div>
  );
}
