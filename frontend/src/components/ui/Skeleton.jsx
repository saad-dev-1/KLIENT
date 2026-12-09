// Placeholder shapes shown while data loads, so the page keeps its layout
// instead of flashing a spinner.

export function Skeleton({ className = '' }) {
  return <div className={`rounded-lg bg-slate-200/70 dark:bg-white/[0.06] animate-pulse motion-reduce:animate-none ${className}`} />;
}

const card = 'bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl';

export function ListSkeleton({ rows = 5, label = 'Loading' }) {
  return (
    <div className={`${card} overflow-hidden`} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4 border-b last:border-b-0 border-slate-100 dark:border-white/5">
          <Skeleton className="w-10 h-10 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5 max-w-[220px]" />
            <Skeleton className="h-3 w-1/4 max-w-[140px]" />
          </div>
          <Skeleton className="hidden sm:block h-3.5 w-24" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6 mb-8">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${card} p-4 sm:p-6 ${i === 0 ? 'col-span-2 lg:col-span-1' : ''} ${i === 3 ? 'col-span-2 lg:col-span-1' : ''}`}>
            <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl mb-4" />
            <Skeleton className="h-3.5 w-24 mb-3" />
            <Skeleton className="h-8 w-32" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ListSkeleton rows={4} label="Loading projects" />
        </div>
        <div className={`${card} p-6 space-y-5`}>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="w-5 h-5 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
