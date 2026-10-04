/** Bordered skeleton while the sandbox loads (doc 05). */
export default function Loading() {
  return (
    <div
      className="flex h-[calc(100dvh-4rem)] flex-col"
      aria-busy="true"
      aria-label="Loading the sandbox"
    >
      <div className="h-14 shrink-0 border-b-2 border-border" />
      <div className="grid min-h-0 flex-1 gap-0 lg:grid-cols-[3fr_2fr]">
        <div className="animate-pulse border-r-2 border-border bg-surface motion-reduce:animate-none" />
        <div className="hidden items-center justify-center lg:flex">
          <div className="h-[70%] w-[45%] animate-pulse rounded-[44px] border-2 border-border bg-surface motion-reduce:animate-none" />
        </div>
      </div>
      <div className="h-48 shrink-0 border-t-2 border-border" />
    </div>
  );
}
