import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 md:px-6"
      aria-busy="true"
      aria-label="Loading the leaderboard"
    >
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-11 w-72" />
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
