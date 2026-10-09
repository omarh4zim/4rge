'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { generatePulse, resolveFlag } from '@/app/actions/teach';
import { Button } from '@/components/ui/button';

export function GeneratePulseButton({
  classId,
  hasReport,
}: {
  classId: string;
  hasReport: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {error && <span className="text-[13.5px] text-danger">{error}</span>}
      <Button
        variant={hasReport ? 'steel' : 'heat'}
        pending={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await generatePulse(classId);
            if (!r.ok) setError(r.error);
            router.refresh();
          })
        }
      >
        {!pending && <Sparkles aria-hidden="true" />}
        {hasReport ? 'Write it again' : "Write this week's pulse"}
      </Button>
    </span>
  );
}

export function ResolveFlagButton({
  flagId,
  classId,
}: {
  flagId: string;
  classId: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      pending={pending}
      onClick={() =>
        start(async () => {
          await resolveFlag(flagId, classId);
          router.refresh();
        })
      }
    >
      {!pending && <Check aria-hidden="true" />} Done
    </Button>
  );
}
