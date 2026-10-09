'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { UserMinus } from 'lucide-react';
import { removeStudent } from '@/app/actions/teach';
import { Button } from '@/components/ui/button';

export function RemoveStudentButton({
  classId,
  userId,
  name,
}: {
  classId: string;
  userId: string;
  name: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Remove ${name} from the class`}
      pending={pending}
      onClick={() => {
        if (
          !confirm(
            `Remove ${name}? They won't be able to rejoin with the code.`
          )
        )
          return;
        start(async () => {
          await removeStudent(classId, userId);
          router.refresh();
        });
      }}
    >
      {!pending && <UserMinus aria-hidden="true" />}
    </Button>
  );
}
