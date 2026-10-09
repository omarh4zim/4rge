'use client';

import { useState, useTransition } from 'react';
import { createClass } from '@/app/actions/teach';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Notice } from '@/components/ui/states';

export function CreateClassForm() {
  const [title, setTitle] = useState('');
  const [codeLabel, setCodeLabel] = useState('');
  const [term, setTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await createClass({ title, codeLabel, term });
          if (r && !r.ok) setError(r.error);
        });
      }}
    >
      <Field
        label="Class name"
        htmlFor="class-title"
        hint="What students see, e.g. Mobile Application Programming."
      >
        <Input
          id="class-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          required
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course code (optional)" htmlFor="class-code-label">
          <Input
            id="class-code-label"
            value={codeLabel}
            onChange={(e) => setCodeLabel(e.target.value)}
            maxLength={40}
            placeholder="CSC 311"
          />
        </Field>
        <Field label="Term (optional)" htmlFor="class-term">
          <Input
            id="class-term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            maxLength={60}
            placeholder="Fall 2026"
          />
        </Field>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button
        type="submit"
        variant="heat"
        size="lg"
        pending={pending}
        disabled={title.trim().length < 2}
      >
        Create class
      </Button>
    </form>
  );
}
