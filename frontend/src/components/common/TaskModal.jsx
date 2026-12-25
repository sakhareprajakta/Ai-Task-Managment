import { useState, useEffect } from "react";
import {
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  MessageSquare,
  Send,
  Trash2,
  Loader2,
  ListChecks,
  ShieldCheck,
  AlertCircle,
  Plus,
} from "lucide-react";
import { api } from "../../Api";
import { StatusBadge, PriorityBadge, formatDate } from "./Badge";
import Modal from "./Modal";
import ConfirmDialog from "./ConfirmDialog";

export default function TaskModal({
  open,
  mode = "create", // "create" | "edit"
  task = null,
  token,
  user,
  canManageTasks,
  teamMembers = [],
  projects = [],
  onClose,
  onSaved,
  onDeleted,
}) {
  const isCreate = mode === "create" || !task;
  const [activeTab, setActiveTab] = useState("details");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState("");
  const [error, setError] = useState("");
  const [approvalNote, setApprovalNote] = useState("");
  const [commentText, setCommentText] = useState("");
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [subtasks, setSubtasks] = useState([]);
  const [comments, setComments] = useState([]);

  const [form, setForm] = useState({
    taskTitle: "",
    taskDesc: "",
    assignedTo: "",
    assignedEmp: "",
    projectId: "",
    priority: "medium",
    status: "todo",
    dueDate: "",
    estimatedHours: "",
    actualHours: 0,
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    setActiveTab("details");
    setApprovalNote("");
    setCommentText("");
    setNewSubtaskTitle("");
    setConfirmDeleteOpen(false);

    if (task && !isCreate) {
      setForm({
        taskTitle: task.taskTitle || "",
        taskDesc: task.taskDesc || "",
        assignedTo: task.assignedTo?._id || task.assignedTo || "",
        assignedEmp: task.assignedEmp || "",
        projectId: task.projectId?._id || task.projectId || "",
        priority: task.priority || "medium",
        status: task.status || "todo",
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "",
        estimatedHours: task.estimatedHours || "",
        actualHours: task.actualHours || 0,
      });
      setSubtasks(task.subtasks || []);
      setComments(task.comments || []);
    } else {
      setForm({
        taskTitle: "",
        taskDesc: "",
        assignedTo: "",
        assignedEmp: "",
        projectId: "",
        priority: "medium",
        status: "todo",
        dueDate: "",
        estimatedHours: "",
        actualHours: 0,
      });
      setSubtasks([]);
      setComments([]);
    }
  }, [open, task, isCreate]);

  const handleAiSuggestDesc = async () => {
    if (!form.taskTitle.trim()) {
      setError("Enter a task title first to generate AI suggestions.");
      return;
    }
    setAiLoading("suggest");
    setError("");
    try {
      const data = await api("/task/suggest", "POST", { input: form.taskTitle }, token);
      if (data.suggestion) {
        setForm((p) => ({ ...p, taskDesc: data.suggestion }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading("");
    }
  };

  const handleAiPriority = async () => {
    if (!form.taskTitle.trim()) {
      setError("Enter a task title first.");
      return;
    }
    setAiLoading("priority");
    setError("");
    try {
      const data = await api(
        "/task/ai/prioritize",
        "POST",
        { title: form.taskTitle, description: form.taskDesc, dueDate: form.dueDate || null },
        token
      );
      setForm((p) => ({
        ...p,
        priority: data.priority || p.priority,
        estimatedHours: data.estimatedHours || p.estimatedHours,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading("");
    }
  };

  const handleAiBreakdown = async () => {
    if (!form.taskTitle.trim()) {
      setError("Enter a task title first to break it down.");
      return;
    }
    setAiLoading("breakdown");
    setError("");
    try {
      const data = await api(
        "/task/ai/breakdown",
        "POST",
        { title: form.taskTitle, description: form.taskDesc },
        token
      );
      const generated = (data.subtasks || []).map((s) => ({
        title: s.title,
        estimatedHours: s.estimatedHours || 1,
        completed: false,
      }));

      if (!isCreate && task?._id) {
        const updatedSubs = await api(
          `/task/${task._id}/subtasks`,
          "POST",
          { subtasks: generated },
          token
        );
        setSubtasks(updatedSubs);
      } else {
        setSubtasks((prev) => [...prev, ...generated]);
      }
      setActiveTab("subtasks");
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading("");
    }
  };

  const handleAddManualSubtask = async (e) => {
    e.preventDefault();
    const title = newSubtaskTitle.trim();
    if (!title) return;
    if (!isCreate && task?._id) {
      try {
        const updated = await api(
          `/task/${task._id}/subtasks`,
          "POST",
          { subtasks: [{ title, estimatedHours: 1 }] },
          token
        );
        setSubtasks(updated);
        setNewSubtaskTitle("");
      } catch (err) {
        setError(err.message);
      }
    } else {
      setSubtasks((prev) => [...prev, { title, estimatedHours: 1, completed: false }]);
      setNewSubtaskTitle("");
    }
  };

  const handleToggleSubtask = async (sub, idx) => {
    if (!isCreate && task?._id && sub._id) {
      try {
        const updated = await api(
          `/task/${task._id}/subtasks/${sub._id}`,
          "PATCH",
          { completed: !sub.completed },
          token
        );
        setSubtasks(updated);
      } catch (err) {
        setError(err.message);
      }
    } else {
      setSubtasks((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, completed: !item.completed } : item))
      );
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !task?._id) return;
    try {
      const updated = await api(
        `/task/${task._id}/comments`,
        "POST",
        { text: commentText.trim() },
        token
      );
      setComments(updated);
      setCommentText("");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.taskTitle.trim()) {
      setError("Task title is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (isCreate) {
        const created = await api(
          "/task/createTask",
          "POST",
          {
            ...form,
            subtasks,
            dueDate: form.dueDate || null,
            projectId: form.projectId || null,
            assignedTo: form.assignedTo || null,
            estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
          },
          token
        );
        onSaved?.(created, "created");
      } else {
        const payload = canManageTasks
          ? {
              ...form,
              dueDate: form.dueDate || null,
              projectId: form.projectId || null,
              assignedTo: form.assignedTo || null,
              estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
              actualHours: Number(form.actualHours) || 0,
            }
          : {
              status: form.status,
              actualHours: Number(form.actualHours) || 0,
            };
        const updated = await api(`/task/${task._id}`, "PUT", payload, token);
        onSaved?.(updated, "updated");
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApproval = async (decision) => {
    if (!task?._id) return;
    setSaving(true);
    setError("");
    try {
      const updated = await api(
        `/task/${task._id}/approve`,
        "POST",
        { decision, note: approvalNote },
        token
      );
      onSaved?.(updated, "updated");
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!task?._id) return;
    setDeleting(true);
    try {
      await api(`/task/${task._id}`, "DELETE", null, token);
      setConfirmDeleteOpen(false);
      onDeleted?.(task._id);
      onClose();
    } catch (err) {
      setError(err.message);
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const assignableUsers = teamMembers.filter((m) => m.role === "user" || canManageTasks);

  const modalSubtitle = isCreate
    ? "Use Gemini AI to generate descriptions, priority, or subtasks."
    : `Assigned to ${task?.assignedEmp || "Unassigned"} • Due ${formatDate(task?.dueDate)}`;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={
          <span className="flex items-center gap-2 flex-wrap">
            <span>
              {isCreate ? "Create New Task" : canManageTasks ? "Task Details" : "Update Task Progress"}
            </span>
            {!isCreate && task && <StatusBadge status={task.status} />}
          </span>
        }
        subtitle={modalSubtitle}
        maxWidth="max-w-2xl"
        footer={
          <>
            <div>
              {!isCreate && canManageTasks && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="btn-danger"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              {activeTab === "details" && (
                <button type="submit" form="task-modal-form" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isCreate ? "Create Task" : "Save Changes"}
                </button>
              )}
            </div>
          </>
        }
      >
        {/* Tabs */}
        {!isCreate && (
          <div role="tablist" aria-label="Task sections" className="flex gap-1 px-6 pt-3 border-b border-slate-100 dark:border-slate-800">
            {[
              { id: "details", label: "Details" },
              { id: "subtasks", label: `Subtasks (${subtasks.length})` },
              { id: "comments", label: `Comments (${comments.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition ${
                  activeTab === tab.id
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="px-6 py-5">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {activeTab === "details" && (
            <form id="task-modal-form" onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="task-title-input" className="label-text">
                  Task Title *
                </label>
                <input
                  id="task-title-input"
                  type="text"
                  autoFocus={isCreate}
                  className="input-field"
                  placeholder="e.g. Build employee onboarding module"
                  value={form.taskTitle}
                  disabled={!canManageTasks && !isCreate}
                  onChange={(e) => setForm((p) => ({ ...p, taskTitle: e.target.value }))}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="task-desc-input" className="label-text mb-0">
                    Description
                  </label>
                  {canManageTasks && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleAiSuggestDesc}
                        disabled={Boolean(aiLoading)}
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-50 dark:bg-violet-950/60 px-2.5 py-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition"
                      >
                        {aiLoading === "suggest" ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        AI Suggest
                      </button>
                      <button
                        type="button"
                        onClick={handleAiPriority}
                        disabled={Boolean(aiLoading)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition"
                      >
                        {aiLoading === "priority" ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        Smart Priority
                      </button>
                      <button
                        type="button"
                        onClick={handleAiBreakdown}
                        disabled={Boolean(aiLoading)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                      >
                        {aiLoading === "breakdown" ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <ListChecks className="h-3 w-3" />
                        )}
                        AI Breakdown
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  id="task-desc-input"
                  rows={3}
                  className="input-field resize-y"
                  placeholder="Add clear goals, acceptance criteria, or notes…"
                  value={form.taskDesc}
                  disabled={!canManageTasks && !isCreate}
                  onChange={(e) => setForm((p) => ({ ...p, taskDesc: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="task-status-select" className="label-text">
                    Status
                  </label>
                  <select
                    id="task-status-select"
                    className="input-field"
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="review">
                      {canManageTasks ? "In Review (Pending Approval)" : "Submit for Manager Review"}
                    </option>
                    {canManageTasks && <option value="done">Completed (Approved)</option>}
                  </select>
                </div>

                <div>
                  <label htmlFor="task-priority-select" className="label-text">
                    Priority
                  </label>
                  {canManageTasks ? (
                    <select
                      id="task-priority-select"
                      className="input-field"
                      value={form.priority}
                      onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  ) : (
                    <div className="py-2">
                      <PriorityBadge priority={form.priority} />
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="task-assignee-select" className="label-text">
                    Assigned Employee
                  </label>
                  {canManageTasks ? (
                    <select
                      id="task-assignee-select"
                      className="input-field"
                      value={form.assignedTo}
                      onChange={(e) => {
                        const member = assignableUsers.find((m) => m._id === e.target.value);
                        setForm((p) => ({
                          ...p,
                          assignedTo: e.target.value,
                          assignedEmp: member?.name || "",
                        }));
                      }}
                    >
                      <option value="">— Unassigned —</option>
                      {assignableUsers.map((m) => (
                        <option key={m._id} value={m._id}>
                          {m.name} ({m.department || "General"})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="py-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                      {form.assignedEmp || user?.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="task-project-select" className="label-text">
                    Project
                  </label>
                  {canManageTasks ? (
                    <select
                      id="task-project-select"
                      className="input-field"
                      value={form.projectId}
                      onChange={(e) => setForm((p) => ({ ...p, projectId: e.target.value }))}
                    >
                      <option value="">— No Project —</option>
                      {projects.map((pr) => (
                        <option key={pr._id} value={pr._id}>
                          {pr.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="py-2 text-sm text-slate-700 dark:text-slate-300">
                      {task?.projectId?.name || "General"}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="task-due-date" className="label-text flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Due Date
                  </label>
                  <input
                    id="task-due-date"
                    type="date"
                    className="input-field"
                    value={form.dueDate}
                    disabled={!canManageTasks && !isCreate}
                    onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="task-est-hours" className="label-text">
                      Est. Hours
                    </label>
                    <input
                      id="task-est-hours"
                      type="number"
                      min="0"
                      step="0.5"
                      className="input-field"
                      placeholder="4"
                      value={form.estimatedHours}
                      disabled={!canManageTasks && !isCreate}
                      onChange={(e) => setForm((p) => ({ ...p, estimatedHours: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="task-actual-hours" className="label-text">
                      Actual Hrs
                    </label>
                    <input
                      id="task-actual-hours"
                      type="number"
                      min="0"
                      step="0.5"
                      className="input-field"
                      placeholder="0"
                      value={form.actualHours}
                      onChange={(e) => setForm((p) => ({ ...p, actualHours: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* Approval panel for Managers/Admins */}
              {!isCreate && canManageTasks && task?.status === "review" && (
                <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <ShieldCheck className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Pending Manager Approval
                    </span>
                  </div>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Add review feedback (optional)…"
                    value={approvalNote}
                    onChange={(e) => setApprovalNote(e.target.value)}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleApproval("approved")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve & Complete
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleApproval("rejected")}
                      className="btn-danger py-2 text-xs"
                    >
                      Request Changes
                    </button>
                  </div>
                </div>
              )}

              {!isCreate && task?.approvalNote && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-white">
                    Latest Review Note:{" "}
                  </span>
                  {task.approvalNote}
                </div>
              )}

              {isCreate && subtasks.length > 0 && (
                <div className="rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/60 p-3.5">
                  <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300 mb-2">
                    {subtasks.length} AI-generated subtask(s) will be saved with this task
                  </p>
                  <ul className="space-y-1 text-xs text-indigo-700 dark:text-indigo-300 list-disc list-inside">
                    {subtasks.map((s, i) => (
                      <li key={i}>
                        {s.title} ({s.estimatedHours}h)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </form>
          )}

          {activeTab === "subtasks" && (
            <div className="space-y-3">
              {canManageTasks && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <form onSubmit={handleAddManualSubtask} className="flex flex-1 gap-2">
                    <input
                      type="text"
                      className="input-field py-2 text-xs"
                      placeholder="Add a subtask manually…"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    />
                    <button type="submit" className="btn-secondary py-2 px-3 text-xs shrink-0">
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={handleAiBreakdown}
                    disabled={Boolean(aiLoading)}
                    className="btn-secondary py-2 text-xs border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/40 hover:bg-indigo-50 shrink-0"
                  >
                    {aiLoading === "breakdown" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    AI Breakdown
                  </button>
                </div>
              )}

              {subtasks.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">
                  No subtasks yet. Add one above or generate a breakdown with AI.
                </p>
              ) : (
                <div className="space-y-2">
                  {subtasks.map((s, idx) => (
                    <button
                      key={s._id || idx}
                      type="button"
                      onClick={() => handleToggleSubtask(s, idx)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700/80 p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        {s.completed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                        )}
                        <span
                          className={`text-sm ${
                            s.completed
                              ? "line-through text-slate-400"
                              : "text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {s.title}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-medium text-slate-400">
                        {s.estimatedHours || 1}h
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "comments" && (
            <div className="space-y-4">
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {comments.length === 0 ? (
                  <div className="py-10 text-center text-slate-400">
                    <MessageSquare className="mx-auto h-7 w-7 mb-2 opacity-50" />
                    <p className="text-sm">No comments yet. Start the discussion!</p>
                  </div>
                ) : (
                  comments.map((c, idx) => (
                    <div
                      key={c._id || idx}
                      className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {c.userName}{" "}
                          <span className="text-[10px] font-medium uppercase text-indigo-600 dark:text-indigo-400 ml-1">
                            {c.userRole === "user" ? "Employee" : c.userRole}
                          </span>
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{c.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  className="input-field"
                  placeholder="Write a comment or progress update…"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button type="submit" aria-label="Send comment" className="btn-primary px-4 shrink-0">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${task?.taskTitle || "this task"}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
