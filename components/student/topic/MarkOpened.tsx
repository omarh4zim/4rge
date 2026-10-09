'use client';

import { useEffect, useRef } from 'react';
import { openTopic } from '@/app/actions/practice';

/** Opening a topic marks it "learning" (never downgrades "got it"). */
export function MarkOpened({ topicId }: { topicId: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void openTopic(topicId);
  }, [topicId]);
  return null;
}
