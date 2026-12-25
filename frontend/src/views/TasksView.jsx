import { useState, useMemo } from "react";
import {
  Search,
  LayoutGrid,
  List,
  Columns3,
  Plus,
  Calendar,
  MessageSquare,
  ListChecks,
  Clock,
  AlertCircle,
  X,
} from "lucide-react";
import { StatusBadge, PriorityBadge, isOverdue, formatDate } from "../components/common/Badge";
import Avatar from "../components/common/Avatar";

const COLUMNS = [
  { id: "todo", title: "To Do", accent: "border-t-slate-400" },
  { id: "in-progress", title: "In Progress", accent: "border-t-indigo-500" },
  { id: "review", title: "In Review", accent: "border-t-amber-500" },
  { id: "done", title: "Completed", accent: "border-t-emerald-500" },
];

export default function TasksView({
  tasks = [],
  projects = [],
  canManageTasks,
  onOpenTask,
  onCreateTask,
  onQuickStatusChange,
}) {
  const [viewMode, setViewMode] = useState("kanban"); // list | grid | kanban
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    projectFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setProjectFilter("all");
  };

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          t.taskTitle?.toLowerCase().includes(q) ||
          t.taskDesc?.toLowerCase().includes(q) ||
          t.assignedEmp?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (projectFilter !== "all") {
        const pid = t.projectId?._id || t.projectId;
        if (pid !== projectFilter) return false;
      }
      return true;
    });
  }, [tasks, search, statusFilter, priorityFilter, projectFilter]);

  const handleDrop = (colId) => {
    setDragOverCol(null);
    if (!draggingId) return;
    if (!canManageTasks && colId === "done") {
      onQuickStatusChange(draggingId, "review");
    } else {
      onQuickStatusChange(draggingId, colId);
    }
    setDraggingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <search className="card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              aria-label="Search tasks"
              className="input-field pl-9 py-2"
              placeholder="Search tasks, employees…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by status"
            className="input-field w-auto py-2"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="review">In Review</option>
            <option value="done">Completed</option>
          </select>

          <select
            aria-label="Filter by priority"
            className="input-field w-auto py-2"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {projects.length > 0 && (
            <select
              aria-label="Filter by project"
              className="input-field w-auto py-2"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="h-3.5 w-3.5" /> Clear ({filtered.length}/{tasks.length})
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1" role="group" aria-label="View layout">
            {[
              { id: "kanban", icon: Columns3, label: "Board" },
              { id: "grid", icon: LayoutGrid, label: "Cards" },
              { id: "list", icon: List, label: "Table" },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={viewMode === m.id}
                  onClick={() => setViewMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    viewMode === m.id
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>

          {canManageTasks && (
            <button type="button" onClick={onCreateTask} className="btn-primary py-2 text-xs">
              <Plus className="h-4 w-4" /> New Task
            </button>
          )}
        </div>
      </search>

      {/* Kanban Board */}
      {viewMode === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => (t.status || "todo") === col.id);
            const isOver = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverCol !== col.id) setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={() => handleDrop(col.id)}
                className={`rounded-2xl border border-t-4 ${col.accent} p-3 min-h-[380px] transition ${
                  isOver
                    ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 ring-2 ring-indigo-500/20"
                    : "bg-slate-100/80 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between px-1 mb-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    {col.title}
                  </h3>
                  <span className="rounded-full bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 shadow-sm">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((task) => {
                    const doneSubs = (task.subtasks || []).filter((s) => s.completed).length;
                    const overdue = isOverdue(task);
                    return (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={() => setDraggingId(task._id)}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onOpenTask(task)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onOpenTask(task);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className={`cursor-pointer rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition ${
                          draggingId === task._id ? "opacity-50 scale-[0.98]" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <PriorityBadge priority={task.priority} />
                          {task.projectId?.name && (
                            <span
                              className="truncate max-w-[120px] rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: `${task.projectId.color || "#4F46E5"}18`,
                                color: task.projectId.color || "#6366F1",
                              }}
                            >
                              {task.projectId.name}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                          {task.taskTitle}
                        </p>
                        {task.taskDesc && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {task.taskDesc}
                          </p>
                        )}
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {task.assignedEmp ? (
                              <Avatar
                                name={task.assignedEmp}
                                color={task.assignedTo?.avatarColor}
                                size="xs"
                              />
                            ) : (
                              <span className="text-[11px] text-slate-400">Unassigned</span>
                            )}
                            <span
                              className={`text-[11px] flex items-center gap-1 ${
                                overdue ? "text-rose-600 dark:text-rose-400 font-semibold" : "text-slate-400"
                              }`}
                            >
                              {overdue && <AlertCircle className="h-3 w-3" />}
                              {task.dueDate ? formatDate(task.dueDate).replace(/, \d{4}/, "") : "—"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            {task.subtasks?.length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <ListChecks className="h-3 w-3" />
                                {doneSubs}/{task.subtasks.length}
                              </span>
                            )}
                            {task.comments?.length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <MessageSquare className="h-3 w-3" />
                                {task.comments.length}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Quick keyboard/mobile status switcher */}
                        <div
                          className="mt-2.5 pt-2 border-t border-slate-100/80 dark:border-slate-800/80 flex items-center justify-between gap-2"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <label htmlFor={`move-${task._id}`} className="sr-only">
                            Change status for {task.taskTitle}
                          </label>
                          <select
                            id={`move-${task._id}`}
                            value={task.status || "todo"}
                            onChange={(e) => onQuickStatusChange(task._id, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="todo">To Do</option>
                            <option value="in-progress">In Progress</option>
                            <option value="review">
                              {canManageTasks ? "In Review" : "Submit for Review"}
                            </option>
                            {canManageTasks && <option value="done">Completed</option>}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                  {colTasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 text-center text-xs text-slate-400">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Card Grid */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.length === 0 ? (
            <div className="card col-span-full py-12 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {hasFilters ? "No tasks match your filters." : "No tasks yet."}
              </p>
              {canManageTasks && !hasFilters && (
                <button type="button" onClick={onCreateTask} className="btn-primary text-xs">
                  <Plus className="h-4 w-4" /> Create First Task
                </button>
              )}
            </div>
          ) : (
            filtered.map((task) => (
              <div
                key={task._id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenTask(task)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpenTask(task);
                  }
                }}
                className="card p-5 cursor-pointer hover:shadow-card-hover hover:border-indigo-300 dark:hover:border-indigo-700 transition flex flex-col justify-between text-left"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {task.taskTitle}
                  </h3>
                  {task.taskDesc && (
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {task.taskDesc}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-2">
                    <Avatar
                      name={task.assignedEmp || "?"}
                      color={task.assignedTo?.avatarColor}
                      size="xs"
                    />
                    <span className="truncate max-w-[110px]">
                      {task.assignedEmp || "Unassigned"}
                    </span>
                  </span>
                  <div className="flex items-center gap-3">
                    {task.estimatedTime && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {task.estimatedTime}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 ${
                        isOverdue(task) ? "text-rose-600 dark:text-rose-400 font-semibold" : ""
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {task.dueDate ? formatDate(task.dueDate).replace(/, \d{4}/, "") : "—"}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === "list" && (
        <div className="card overflow-hidden">
          <div tabIndex={0} role="region" aria-labelledby="tasks-table-caption" className="table-container max-h-[65vh]">
            <table className="w-full text-left text-sm border-separate border-spacing-0">
              <caption id="tasks-table-caption" className="sr-only">
                Tasks list
              </caption>
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 border-b border-slate-100 dark:border-slate-700">Task</th>
                  <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Assignee</th>
                  <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Priority</th>
                  <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Status</th>
                  <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Due Date</th>
                  <th className="px-6 py-3 text-right border-b border-slate-100 dark:border-slate-700">Estimate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-400">
                      No tasks found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((task) => (
                    <tr
                      key={task._id}
                      tabIndex={0}
                      onClick={() => onOpenTask(task)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onOpenTask(task);
                        }
                      }}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition"
                    >
                      <th scope="row" className="px-6 py-3.5 font-normal text-left">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {task.taskTitle}
                        </p>
                        {task.projectId?.name && (
                          <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                            {task.projectId.name}
                          </p>
                        )}
                      </th>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={task.assignedEmp || "?"}
                            color={task.assignedTo?.avatarColor}
                            size="xs"
                          />
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {task.assignedEmp || "Unassigned"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={task.status} />
                      </td>
                      <td
                        className={`px-4 py-3.5 text-xs ${
                          isOverdue(task)
                            ? "text-rose-600 dark:text-rose-400 font-semibold"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {formatDate(task.dueDate)}
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">
                        {task.estimatedTime || (task.estimatedHours ? `${task.estimatedHours}h` : "—")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
