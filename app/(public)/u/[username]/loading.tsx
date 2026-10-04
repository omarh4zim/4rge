import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 md:px-6"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  );
}
