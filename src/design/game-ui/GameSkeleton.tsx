export function GameSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-28 rounded-xl bg-[var(--bg-card)]" />
          <div className="space-y-2">
            <div className="h-6 w-44 rounded-lg bg-[var(--bg-card)]" />
            <div className="h-3.5 w-64 rounded-lg bg-[var(--bg-card)]" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-16 rounded-xl bg-[var(--bg-card)]" />
          <div className="h-8 w-20 rounded-xl bg-[var(--bg-card)]" />
          <div className="h-8 w-16 rounded-xl bg-[var(--bg-card)]" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,540px)_1fr]">
        <div className="medylan-card h-[460px] p-5" />
        <div className="medylan-card h-[320px] p-5" />
      </div>
    </div>
  );
}
