import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-6"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-11 w-full" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-40 w-full" />
      ))}
    </div>
  );
}
