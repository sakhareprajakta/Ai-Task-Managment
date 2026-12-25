import { useState } from "react";
import { Plus, FolderKanban, Calendar, Trash2, Loader2, Edit3 } from "lucide-react";
import { api } from "../Api";
import { formatDate } from "../components/common/Badge";
import Avatar from "../components/common/Avatar";
import Modal from "../components/common/Modal";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { useToast } from "../components/common/Toast";

const COLORS = ["#4F46E5", "#7C3AED", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899"];

const STATUS_STYLES = {
  active: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300",
  "on-hold": "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300",
  completed: "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300",
};

export default function ProjectsView({
  token,
  role,
  projects = [],
  managers = [],
  departments = [],
  onRefresh,
}) {
  const { showToast } = useToast();
  const canManage = role === "admin" || role === "manager";
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    department: departments[0]?.name || "Engineering",
    managerId: "",
    status: "active",
    dueDate: "",
    color: "#4F46E5",
  });

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({
      name: "",
      description: "",
      department: departments[0]?.name || "Engineering",
      managerId: "",
      status: "active",
      dueDate: "",
      color: "#4F46E5",
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setError("");
    setForm({
      name: p.name || "",
      description: p.description || "",
      department: p.department || "General",
      managerId: p.managerId?._id || p.managerId || "",
      status: p.status || "active",
      dueDate: p.dueDate ? new Date(p.dueDate).toISOString().slice(0, 10) : "",
      color: p.color || "#4F46E5",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Project name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, dueDate: form.dueDate || null };
      if (editing) {
        await api(`/projects/${editing._id}`, "PUT", payload, token);
        showToast("Project updated!", "success");
      } else {
        await api("/projects", "POST", payload, token);
        showToast("Project created!", "success");
      }
      setModalOpen(false);
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/projects/${deleteTarget._id}`, "DELETE", null, token);
      showToast(`Deleted project "${deleteTarget.name}"`, "info");
      setDeleteTarget(null);
      await onRefresh?.();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Projects</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize related tasks, deadlines, and progress across teams.
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={openCreate} className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="card py-16 text-center space-y-3">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No projects yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create a project to group tasks and monitor milestone completion.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const s = p.stats || { total: 0, completed: 0, progress: 0 };
            return (
              <div
                key={p._id}
                className="card p-5 flex flex-col justify-between hover:shadow-card-hover transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: p.color || "#4F46E5" }}
                    >
                      <FolderKanban className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          STATUS_STYLES[p.status] || STATUS_STYLES.active
                        }`}
                      >
                        {p.status}
                      </span>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            aria-label={`Edit ${p.name}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.name}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{p.name}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {p.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-600 dark:text-slate-300">Progress</span>
                      <span className="font-bold text-slate-900 dark:text-white">{s.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${s.progress}%`,
                          backgroundColor: p.color || "#4F46E5",
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {s.completed} / {s.total} tasks completed
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-2">
                      {p.managerId?.name && (
                        <>
                          <Avatar name={p.managerId.name} color={p.managerId.avatarColor} size="xs" />
                          <span>{p.managerId.name}</span>
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {p.dueDate ? formatDate(p.dueDate) : "Flexible"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Project" : "Create Project"}
        icon={FolderKanban}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="proj-name" className="label-text">
              Project Name *
            </label>
            <input
              id="proj-name"
              type="text"
              autoFocus
              className="input-field"
              placeholder="e.g. Employee Onboarding Portal"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="proj-desc" className="label-text">
              Description
            </label>
            <textarea
              id="proj-desc"
              rows={2}
              className="input-field resize-y"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="proj-dept" className="label-text">
                Department
              </label>
              <input
                id="proj-dept"
                type="text"
                className="input-field"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="proj-date" className="label-text">
                Target Date
              </label>
              <input
                id="proj-date"
                type="date"
                className="input-field"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
          </div>
          {editing && (
            <div>
              <label htmlFor="proj-status" className="label-text">
                Status
              </label>
              <select
                id="proj-status"
                className="input-field"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="on-hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          )}
          {role === "admin" && managers.length > 0 && (
            <div>
              <label htmlFor="proj-mgr" className="label-text">
                Project Manager
              </label>
              <select
                id="proj-mgr"
                className="input-field"
                value={form.managerId}
                onChange={(e) => setForm((p) => ({ ...p, managerId: e.target.value }))}
              >
                <option value="">— Select Manager —</option>
                {managers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <span className="label-text">Accent Color</span>
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Select color ${c}`}
                  aria-pressed={form.color === c}
                  onClick={() => setForm((p) => ({ ...p, color: c }))}
                  className={`h-7 w-7 rounded-full transition ${
                    form.color === c
                      ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110"
                      : ""
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Save Project" : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete project "${deleteTarget?.name || ""}"? Linked tasks will remain in your workspace without a project tag.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
