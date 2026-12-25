import { useState } from "react";
import { CheckCircle2, XCircle, ClipboardCheck, Loader2 } from "lucide-react";
import { PriorityBadge, formatDate } from "../components/common/Badge";
import Avatar from "../components/common/Avatar";
import { api } from "../Api";
import { useToast } from "../components/common/Toast";

export default function ApprovalsView({ token, tasks = [], onOpenTask, onRefresh }) {
  const { showToast } = useToast();
  const [notes, setNotes] = useState({});
  const [processingId, setProcessingId] = useState("");

  const queue = tasks.filter((t) => t.status === "review" || t.approvalStatus === "pending");

  const handleDecision = async (taskId, decision) => {
    setProcessingId(taskId);
    try {
      await api(
        `/task/${taskId}/approve`,
        "POST",
        { decision, note: notes[taskId] || "" },
        token
      );
      showToast(
        decision === "approved" ? "Task approved and completed!" : "Changes requested on task.",
        decision === "approved" ? "success" : "info"
      );
      await onRefresh?.();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setProcessingId("");
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Task Approval Queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Review completed work submitted by your team before marking tasks as Done.
            </p>
          </div>
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="card py-16 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500 mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-white">All caught up!</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            No tasks are currently waiting for manager approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {queue.map((task) => (
            <div key={task._id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <PriorityBadge priority={task.priority} />
                    <span className="text-[11px] text-slate-400">
                      Due {formatDate(task.dueDate)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="text-left text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                  >
                    {task.taskTitle}
                  </button>
                  {task.taskDesc && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {task.taskDesc}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3.5 py-2.5">
                <span className="flex items-center gap-2">
                  <Avatar name={task.assignedEmp || "?"} color={task.assignedTo?.avatarColor} size="xs" />
                  Submitted by <strong>{task.assignedEmp || "Employee"}</strong>
                </span>
                <span>
                  Actual: <strong>{task.actualHours || 0}h</strong>
                  {task.estimatedHours ? ` / ${task.estimatedHours}h` : ""}
                </span>
              </div>

              <input
                type="text"
                aria-label={`Approval feedback for ${task.taskTitle}`}
                className="input-field py-2 text-xs"
                placeholder="Add approval or feedback note (optional)…"
                value={notes[task._id] || ""}
                onChange={(e) => setNotes((p) => ({ ...p, [task._id]: e.target.value }))}
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={processingId === task._id}
                  onClick={() => handleDecision(task._id, "approved")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-60"
                >
                  {processingId === task._id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Approve & Complete
                </button>
                <button
                  type="button"
                  disabled={processingId === task._id}
                  onClick={() => handleDecision(task._id, "rejected")}
                  className="btn-danger py-2.5 px-4 text-xs"
                >
                  <XCircle className="h-4 w-4" /> Return
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
