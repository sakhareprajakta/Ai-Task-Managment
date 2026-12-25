import { useEffect, useState } from "react";
import { Search, CheckSquare, ArrowRight, Sparkles, LayoutDashboard } from "lucide-react";
import Modal from "./Modal";
import { StatusBadge, PriorityBadge } from "./Badge";

export default function CommandPalette({
  open,
  onClose,
  tasks = [],
  navItems = [],
  onSelectView,
  onOpenTask,
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const q = query.trim().toLowerCase();

  const matchingViews = navItems
    .filter((item) => !item.action)
    .filter((item) => !q || item.label.toLowerCase().includes(q))
    .slice(0, 5);

  const matchingTasks = tasks
    .filter(
      (t) =>
        !q ||
        t.taskTitle?.toLowerCase().includes(q) ||
        t.assignedEmp?.toLowerCase().includes(q) ||
        t.projectId?.name?.toLowerCase().includes(q)
    )
    .slice(0, 6);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Jump & Search"
      subtitle="Navigate to any view or open a task immediately."
      icon={Search}
      maxWidth="max-w-xl"
    >
      <div className="p-4 space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            autoFocus
            className="input-field pl-10"
            placeholder="Search tasks, assignees, projects, or pages…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
          {matchingViews.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Pages
              </p>
              <div className="space-y-1">
                {matchingViews.map((v) => {
                  const Icon = v.icon || LayoutDashboard;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        onSelectView?.(v.id);
                        onClose?.();
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 transition"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Icon className="h-4 w-4 text-slate-400" />
                        {v.label}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Tasks {matchingTasks.length > 0 && `(${matchingTasks.length})`}
            </p>
            {matchingTasks.length === 0 ? (
              <p className="px-3 py-4 text-xs text-slate-400 text-center">
                No matching tasks found.
              </p>
            ) : (
              <div className="space-y-1">
                {matchingTasks.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => {
                      onOpenTask?.(t);
                      onClose?.();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/80 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckSquare className="h-4 w-4 shrink-0 text-indigo-500" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {t.taskTitle}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {t.assignedEmp || "Unassigned"}
                          {t.projectId?.name ? ` • ${t.projectId.name}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-indigo-500" /> Tip: Press Ctrl+K anytime to search
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </Modal>
  );
}
