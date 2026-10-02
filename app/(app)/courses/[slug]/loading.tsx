import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 md:px-6"
      aria-busy="true"
      aria-label="Loading course"
    >
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-11 w-72" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}
