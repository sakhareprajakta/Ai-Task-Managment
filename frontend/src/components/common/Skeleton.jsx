export default function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading workspace">
      {/* Banner skeleton */}
      <div className="h-32 rounded-2xl bg-gradient-to-r from-indigo-500/20 to-violet-500/20 dark:from-indigo-500/15 dark:to-violet-500/15" />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-700" />
            </div>
            <div className="h-7 w-16 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6 lg:col-span-2 h-72 space-y-4">
          <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-52 rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="card p-6 h-72 space-y-4">
          <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mx-auto h-44 w-44 rounded-full bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
