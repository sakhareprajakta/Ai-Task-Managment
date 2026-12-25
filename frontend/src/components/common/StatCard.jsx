const TONES = {
  indigo: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
  violet: "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400",
  emerald: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",
  sky: "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400",
  slate: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

export default function StatCard({ label, value, subtitle, icon: Icon, tone = "indigo", onClick }) {
  const content = (
    <div className="flex items-start justify-between gap-3 w-full text-left">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            TONES[tone] || TONES.indigo
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="card p-5 w-full text-left transition-all duration-200 hover:shadow-card-hover hover:border-indigo-300 dark:hover:border-indigo-700 hover:-translate-y-0.5 cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="card p-5 transition-all duration-200 hover:shadow-card-hover">
      {content}
    </div>
  );
}
