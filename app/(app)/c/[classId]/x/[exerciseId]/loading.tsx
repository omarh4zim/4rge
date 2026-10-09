import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading the exercise"
      className="grid min-h-[calc(100dvh-4rem)] gap-4 p-4 lg:grid-cols-[400px_1fr]"
    >
      <div className="space-y-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-40 w-full" />
      </div>
      <Skeleton className="h-full min-h-96 w-full" />
    </div>
  );
}
