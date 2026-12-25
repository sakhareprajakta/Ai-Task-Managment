import { Activity, CheckSquare, Users, FolderKanban, Building2, Sparkles } from "lucide-react";

const ICONS = {
  task: { icon: CheckSquare, tone: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400" },
  user: { icon: Users, tone: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400" },
  employee: { icon: Users, tone: "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400" },
  project: { icon: FolderKanban, tone: "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400" },
  department: { icon: Building2, tone: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400" },
  ai: { icon: Sparkles, tone: "bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-600 dark:text-fuchsia-400" },
};

export default function ActivityView({ logs = [] }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
        <Activity className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Activity & Audit Timeline
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Accountability log tracking who created, updated, or approved changes.
          </p>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-400">
          No activity recorded yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {logs.map((log) => {
            const meta = ICONS[log.entityType] || ICONS.task;
            const Icon = meta.icon;
            return (
              <div
                key={log._id}
                className="flex items-start gap-4 px-6 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {log.actorName}
                    </span>{" "}
                    <span className="text-slate-600 dark:text-slate-300">
                      {log.action.toLowerCase()}
                    </span>
                  </p>
                  {log.details && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {log.details}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[11px] font-medium text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                  <span className="inline-block mt-1 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    {log.actorRole === "user" ? "Employee" : log.actorRole}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
