'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { enrollInCourse } from '@/app/actions/courses';

/** Enroll in a public course (enroll_public), then open its course page. */
export function EnrollButton({
  courseId,
  title,
}: {
  courseId: string;
  title: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="primary"
        size="lg"
        disabled={pending}
        aria-label={`Enroll in ${title}`}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await enrollInCourse(courseId);
            if (res?.error) setError(res.error);
          })
        }
      >
        {pending ? 'Enrolling…' : 'Enroll free'}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
