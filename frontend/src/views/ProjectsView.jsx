import { useState } from "react";
import { Plus, FolderKanban, Calendar, Trash2, X, Loader2 } from "lucide-react";
import { api } from "../Api";
import { formatDate } from "../components/common/Badge";
import Avatar from "../components/common/Avatar";

const COLORS = ["#4F46E5", "#7C3AED", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899"];

export default function ProjectsView({
  token,
  role,
  projects = [],
  managers = [],
  departments = [],
  onRefresh,
}) {
  const canManage = role === "admin" || role === "manager";
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    department: departments[0]?.name || "Engineering",
    managerId: "",
    dueDate: "",
    color: "#4F46E5",
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Project name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api("/projects", "POST", form, token);
      setModalOpen(false);
      setForm({
        name: "",
        description: "",
        department: departments[0]?.name || "Engineering",
        managerId: "",
        dueDate: "",
        color: "#4F46E5",
      });
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await api(`/projects/${project._id}`, "DELETE", null, token);
      await onRefresh?.();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Projects</h2>
          <p className="text-xs text-slate-500">Organize related tasks, deadlines, and progress across teams.</p>
        </div>
        {canManage && (
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="card py-16 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-700">No projects yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create a project to group tasks and monitor milestone completion.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const s = p.stats || { total: 0, completed: 0, progress: 0 };
            return (
              <div key={p._id} className="card p-5 flex flex-col justify-between hover:shadow-card-hover transition">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: p.color || "#4F46E5" }}
                    >
                      <FolderKanban className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-700">
                        {p.status}
                      </span>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                    {p.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-600">Progress</span>
                      <span className="font-bold text-slate-900">{s.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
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

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Create Project</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="label-text">Project Name *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Employee Onboarding Portal"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label-text">Description</label>
                <textarea
                  rows={2}
                  className="input-field resize-none"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Department</label>
                  <input
                    type="text"
                    className="input-field"
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label-text">Target Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.dueDate}
                    onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  />
                </div>
              </div>
              {role === "admin" && managers.length > 0 && (
                <div>
                  <label className="label-text">Project Manager</label>
                  <select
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
                <label className="label-text">Accent Color</label>
                <div className="flex items-center gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, color: c }))}
                      className={`h-7 w-7 rounded-full transition ${
                        form.color === c ? "ring-2 ring-offset-2 ring-slate-900 scale-110" : ""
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
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
