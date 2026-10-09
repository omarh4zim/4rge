'use client';

import { useState, useTransition } from 'react';
import { Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { Notice } from '@/components/ui/states';
import { createClient } from '@/lib/supabase/client';

/** "Something's wrong here": goes straight to the teacher's flags list. */
export function FlagButton({
  classId,
  topicId,
  userId,
}: {
  classId: string;
  topicId: string;
  userId: string;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Flag aria-hidden="true" /> Something&apos;s wrong here
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Tell your teacher"
      >
        <div className="space-y-4 p-5">
          {done ? (
            <Notice tone="success">
              Sent. Your teacher sees it on their class page.
            </Notice>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  const { error: err } = await createClient()
                    .from('flags')
                    .insert({
                      user_id: userId,
                      course_id: classId,
                      topic_id: topicId,
                      note: note.trim().slice(0, 1000),
                    });
                  if (err) setError("It didn't send. Try again.");
                  else setDone(true);
                });
              }}
            >
              <label htmlFor="flag-note" className="text-[15px]">
                What&apos;s confusing or wrong? Your teacher reads these.
              </label>
              <Textarea
                id="flag-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="e.g. The example says 25.0 but it prints 25"
              />
              {error && <Notice tone="error">{error}</Notice>}
              <Button
                type="submit"
                variant="heat"
                pending={pending}
                disabled={note.trim().length < 3}
              >
                Send to my teacher
              </Button>
            </form>
          )}
        </div>
      </Dialog>
    </>
  );
}
