import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import Modal from "../components/common/Modal";
import { StatusBadge, PriorityBadge } from "../components/common/Badge";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PRIORITY_DOT = {
  low: "bg-slate-400",
  medium: "bg-sky-500",
  high: "bg-orange-500",
  urgent: "bg-rose-500",
};

export default function CalendarView({ tasks = [], onOpenTask }) {
  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const tasksByDay = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const d = new Date(t.dueDate);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const key = d.getDate();
        if (!map[key]) map[key] = [];
        map[key].push(t);
      }
    }
    return map;
  }, [tasks, year, month]);

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const selectedDayTasks = selectedDay ? tasksByDay[selectedDay] || [] : [];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any task pill to view details or click a day to see all due items.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              {DAYS.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 dark:divide-slate-800">
              {cells.map((day, idx) => {
                const isToday = isCurrentMonth && day === today.getDate();
                const dayTasks = day ? tasksByDay[day] || [] : [];
                return (
                  <div
                    key={idx}
                    className={`min-h-[108px] p-2 ${
                      day ? "bg-white dark:bg-slate-900" : "bg-slate-50/50 dark:bg-slate-950/40"
                    }`}
                  >
                    {day && (
                      <>
                        <button
                          type="button"
                          onClick={() => dayTasks.length > 0 && setSelectedDay(day)}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition ${
                            isToday
                              ? "bg-indigo-600 text-white"
                              : dayTasks.length > 0
                                ? "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                : "text-slate-500 dark:text-slate-500 cursor-default"
                          }`}
                        >
                          {day}
                        </button>
                        <div className="mt-1 space-y-1">
                          {dayTasks.slice(0, 3).map((t) => (
                            <button
                              key={t._id}
                              type="button"
                              onClick={() => onOpenTask(t)}
                              className={`flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] font-medium transition truncate ${
                                t.status === "done"
                                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 line-through opacity-75"
                                  : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                  PRIORITY_DOT[t.priority] || PRIORITY_DOT.medium
                                }`}
                              />
                              <span className="truncate">{t.taskTitle}</span>
                            </button>
                          ))}
                          {dayTasks.length > 3 && (
                            <button
                              type="button"
                              onClick={() => setSelectedDay(day)}
                              className="px-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                            >
                              +{dayTasks.length - 3} more
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Day Agenda Modal */}
      <Modal
        open={Boolean(selectedDay)}
        onClose={() => setSelectedDay(null)}
        title={
          selectedDay
            ? new Date(year, month, selectedDay).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })
            : ""
        }
        subtitle={`${selectedDayTasks.length} task(s) scheduled`}
        icon={CalendarIcon}
        maxWidth="max-w-md"
      >
        <div className="p-4 space-y-2.5">
          {selectedDayTasks.map((t) => (
            <button
              key={t._id}
              type="button"
              onClick={() => {
                setSelectedDay(null);
                onOpenTask(t);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700/80 p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {t.taskTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.assignedEmp || "Unassigned"}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <PriorityBadge priority={t.priority} />
                <StatusBadge status={t.status} />
              </div>
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
