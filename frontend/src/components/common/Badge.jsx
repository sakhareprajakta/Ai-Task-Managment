export const STATUS_META = {
  todo: {
    label: "To Do",
    bg: "bg-slate-100 dark:bg-slate-800",
    text: "text-slate-700 dark:text-slate-300",
    dot: "bg-slate-400",
    ring: "border-slate-200 dark:border-slate-700",
  },
  "in-progress": {
    label: "In Progress",
    bg: "bg-indigo-50 dark:bg-indigo-950/60",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
    ring: "border-indigo-200 dark:border-indigo-800/70",
  },
  review: {
    label: "In Review",
    bg: "bg-amber-50 dark:bg-amber-950/60",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    ring: "border-amber-200 dark:border-amber-800/70",
  },
  done: {
    label: "Completed",
    bg: "bg-emerald-50 dark:bg-emerald-950/60",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    ring: "border-emerald-200 dark:border-emerald-800/70",
  },
};

export const PRIORITY_META = {
  low: { label: "Low", bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-600 dark:text-slate-300" },
  medium: { label: "Medium", bg: "bg-sky-50 dark:bg-sky-950/60", text: "text-sky-700 dark:text-sky-300" },
  high: { label: "High", bg: "bg-orange-50 dark:bg-orange-950/60", text: "text-orange-700 dark:text-orange-300" },
  urgent: { label: "Urgent", bg: "bg-rose-50 dark:bg-rose-950/60", text: "text-rose-700 dark:text-rose-300" },
};

export const ROLE_META = {
  admin: { label: "Admin", bg: "bg-violet-50 dark:bg-violet-950/60", text: "text-violet-700 dark:text-violet-300", border: "border-violet-200 dark:border-violet-800/70" },
  manager: { label: "Manager", bg: "bg-indigo-50 dark:bg-indigo-950/60", text: "text-indigo-700 dark:text-indigo-300", border: "border-indigo-200 dark:border-indigo-800/70" },
  user: { label: "Employee", bg: "bg-emerald-50 dark:bg-emerald-950/60", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-200 dark:border-emerald-800/70" },
};

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.todo;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.bg} ${meta.text} ${meta.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${meta.bg} ${meta.text}`}
    >
      {meta.label}
    </span>
  );
}

export function RoleBadge({ role }) {
  const meta = ROLE_META[role] || ROLE_META.user;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
    >
      {meta.label}
    </span>
  );
}

export function isOverdue(task) {
  if (!task?.dueDate || task.status === "done") return false;
  return new Date(task.dueDate) < new Date();
}

export function formatDate(dateVal) {
  if (!dateVal) return "No due date";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
