'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { RotateCw, Rocket, Undo2 } from 'lucide-react';
import { publishLecture } from '@/app/actions/teach';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import {
  continueImport,
  emptyProgress,
  type ImportProgress,
} from './import-pipeline';
import { ProgressList } from './LectureUploader';

export function PublishLectureButton({
  lectureId,
  published,
}: {
  lectureId: string;
  published: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        variant={published ? 'ghost' : 'heat'}
        pending={pending}
        onClick={() =>
          start(async () => {
            const r = await publishLecture(lectureId, !published);
            if (!r.ok) setError(r.error);
            router.refresh();
          })
        }
      >
        {published ? (
          <Undo2 aria-hidden="true" />
        ) : (
          <Rocket aria-hidden="true" />
        )}
        {published ? 'Unpublish' : 'Publish'}
      </Button>
      {error && <span className="text-[13px] text-danger">{error}</span>}
    </span>
  );
}

/** Picks an interrupted import up where it stopped. */
export function ResumeImportButton({
  lectureId,
  fileName,
}: {
  lectureId: string;
  fileName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>(emptyProgress());
  const [running, setRunning] = useState(false);
  return (
    <>
      <Button
        variant="steel"
        onClick={async () => {
          setOpen(true);
          setRunning(true);
          setProgress({ ...emptyProgress(), upload: 'done' });
          await continueImport(lectureId, fileName, (fn) =>
            setProgress((p) => fn(p))
          );
          setRunning(false);
          router.refresh();
        }}
      >
        <RotateCw aria-hidden="true" /> Continue import
      </Button>
      <Dialog
        open={open}
        onClose={() => !running && setOpen(false)}
        title="Importing"
      >
        <div className="p-5">
          <ProgressList p={progress} />
          {progress.error && (
            <p className="mt-3 text-[14px] text-danger">{progress.error}</p>
          )}
          {!running && (
            <Button
              variant="steel"
              className="mt-5"
              onClick={() => setOpen(false)}
            >
              Close
            </Button>
          )}
        </div>
      </Dialog>
    </>
  );
}
