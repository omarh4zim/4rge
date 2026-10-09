'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { RotateCw } from 'lucide-react';
import {
  archiveClass,
  deleteClass,
  rotateJoinCode,
  updateClass,
} from '@/app/actions/teach';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Panel } from '@/components/ui/panel';
import { Notice } from '@/components/ui/states';

type Course = {
  id: string;
  title: string;
  codeLabel: string;
  term: string;
  joinCode: string;
  joinCodeEnabled: boolean;
  tutorDailyLimit: number;
  anonymizeQuestions: boolean;
  archived: boolean;
};

function Row({
  title,
  children,
  description,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-5 border-t border-line py-8 first:border-t-0 first:pt-0 md:grid-cols-[260px_1fr]">
      <div>
        <h2 className="text-[28px]">{title}</h2>
        {description && (
          <p className="mt-1 text-[14.5px] text-muted">{description}</p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function ClassSettings({ course }: { course: Course }) {
  const router = useRouter();
  const [f, setF] = useState(course);
  const [msg, setMsg] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const r = await updateClass({
        classId: course.id,
        title: f.title,
        codeLabel: f.codeLabel,
        term: f.term,
        tutorDailyLimit: f.tutorDailyLimit,
        anonymizeQuestions: f.anonymizeQuestions,
        joinCodeEnabled: f.joinCodeEnabled,
      });
      setMsg(
        r.ok
          ? { tone: 'success', text: 'Saved.' }
          : { tone: 'error', text: r.error }
      );
      router.refresh();
    });

  return (
    <div className="max-w-4xl">
      <Row title="Class" description="What students see.">
        <Panel className="space-y-4 p-5">
          <Field label="Class name" htmlFor="s-title">
            <Input
              id="s-title"
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Course code" htmlFor="s-code">
              <Input
                id="s-code"
                value={f.codeLabel}
                onChange={(e) => setF({ ...f, codeLabel: e.target.value })}
              />
            </Field>
            <Field label="Term" htmlFor="s-term">
              <Input
                id="s-term"
                value={f.term}
                onChange={(e) => setF({ ...f, term: e.target.value })}
              />
            </Field>
          </div>
        </Panel>
      </Row>

      <Row
        title="Joining"
        description="Students join with this code. Turn it off once everyone is in."
      >
        <Panel className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[28px] font-bold tracking-[0.2em] text-[#ffe6a6]">
              {course.joinCode}
            </span>
            <Button
              variant="steel"
              pending={pending}
              onClick={() => {
                if (confirm('Make a new code? The old one stops working.'))
                  start(async () => {
                    const r = await rotateJoinCode(course.id);
                    setMsg(
                      r.ok
                        ? { tone: 'success', text: 'New code ready.' }
                        : { tone: 'error', text: r.error }
                    );
                    router.refresh();
                  });
              }}
            >
              {!pending && <RotateCw aria-hidden="true" />} New code
            </Button>
          </div>
          <label className="flex items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              className="size-5 accent-[var(--color-ember)]"
              checked={f.joinCodeEnabled}
              onChange={(e) =>
                setF({ ...f, joinCodeEnabled: e.target.checked })
              }
            />
            New students can join with the code
          </label>
        </Panel>
      </Row>

      <Row
        title="Tutor"
        description="The AI tutor answers from your slides and never gives full solutions."
      >
        <Panel className="space-y-4 p-5">
          <Field
            label="Questions per student per day"
            htmlFor="s-limit"
            hint="0 turns the tutor off for this class."
          >
            <Input
              id="s-limit"
              type="number"
              min={0}
              max={200}
              value={f.tutorDailyLimit}
              onChange={(e) =>
                setF({ ...f, tutorDailyLimit: Number(e.target.value) })
              }
              className="w-32"
            />
          </Field>
          <label className="flex items-start gap-3 text-[15px]">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-[var(--color-ember)]"
              checked={f.anonymizeQuestions}
              onChange={(e) =>
                setF({ ...f, anonymizeQuestions: e.target.checked })
              }
            />
            <span>
              Hide names on tutor questions
              <span className="block text-[13.5px] text-muted">
                You still see what was asked, not who asked it.
              </span>
            </span>
          </label>
        </Panel>
      </Row>

      <div className="flex items-center gap-3 border-t border-line py-6">
        <Button variant="heat" size="lg" pending={pending} onClick={save}>
          Save settings
        </Button>
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      </div>

      <Row
        title="End of term"
        description="Archive keeps everything readable but closes joining. Deleting removes the class for everyone."
      >
        <Panel className="space-y-5 border-danger/30 p-5">
          <Button
            variant="steel"
            onClick={() =>
              start(async () => {
                const r = await archiveClass(course.id, !course.archived);
                setMsg(
                  r.ok
                    ? {
                        tone: 'success',
                        text: course.archived
                          ? 'Class reopened.'
                          : 'Class archived.',
                      }
                    : { tone: 'error', text: r.error }
                );
                router.refresh();
              })
            }
          >
            {course.archived ? 'Reopen the class' : 'Archive the class'}
          </Button>
          <div className="space-y-2">
            <Field
              label={`Type “${course.title}” to delete the class`}
              htmlFor="s-delete"
            >
              <Input
                id="s-delete"
                value={confirmTitle}
                onChange={(e) => setConfirmTitle(e.target.value)}
              />
            </Field>
            <Button
              variant="danger"
              disabled={confirmTitle.trim() !== course.title || pending}
              onClick={() =>
                start(async () => {
                  const r = await deleteClass(course.id, confirmTitle);
                  if (r && !r.ok) setMsg({ tone: 'error', text: r.error });
                })
              }
            >
              Delete class forever
            </Button>
          </div>
        </Panel>
      </Row>
    </div>
  );
}
