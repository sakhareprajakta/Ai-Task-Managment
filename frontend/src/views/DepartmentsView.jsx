import { useState } from "react";
import { Building2, Plus, Trash2, Users, Loader2, Edit3 } from "lucide-react";
import Avatar from "../components/common/Avatar";
import Modal from "../components/common/Modal";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { useToast } from "../components/common/Toast";
import { api } from "../Api";

export default function DepartmentsView({ token, departments = [], managers = [], onRefresh }) {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", managerId: "" });

  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({ name: "", description: "", managerId: "" });
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setError("");
    setForm({
      name: d.name || "",
      description: d.description || "",
      managerId: d.managerId?._id || d.managerId || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Department name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await api(`/departments/${editing._id}`, "PUT", form, token);
        showToast("Department updated!", "success");
      } else {
        await api("/departments", "POST", form, token);
        showToast("Department created!", "success");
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
      await api(`/departments/${deleteTarget._id}`, "DELETE", null, token);
      showToast(`Deleted department "${deleteTarget.name}"`, "info");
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
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Department Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Structure your organization into clear departments and assign department heads.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Add Department
        </button>
      </div>

      {departments.length === 0 ? (
        <div className="card py-16 text-center space-y-2">
          <Building2 className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No departments created yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add Engineering, Design, Marketing, or HR to organize your teams.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {departments.map((d) => (
            <div key={d._id} className="card p-5 flex flex-col justify-between hover:shadow-card-hover transition">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(d)}
                      aria-label={`Edit ${d.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(d)}
                      aria-label={`Delete ${d.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 dark:hover:text-rose-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{d.name}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {d.description || "Core organizational unit."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  {d.memberCount || 0} member(s)
                </span>
                {d.managerId?.name ? (
                  <span className="flex items-center gap-1.5">
                    <Avatar name={d.managerId.name} color={d.managerId.avatarColor} size="xs" />
                    {d.managerId.name}
                  </span>
                ) : (
                  <span className="text-slate-400">No head assigned</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Department" : "New Department"}
        icon={Building2}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="dept-name" className="label-text">
              Department Name *
            </label>
            <input
              id="dept-name"
              type="text"
              autoFocus
              className="input-field"
              placeholder="e.g. Engineering"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="dept-desc" className="label-text">
              Description
            </label>
            <textarea
              id="dept-desc"
              rows={2}
              className="input-field resize-y"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="dept-mgr" className="label-text">
              Department Manager
            </label>
            <select
              id="dept-mgr"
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
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Department"
        message={`Delete department "${deleteTarget?.name || ""}"?`}
        confirmLabel="Delete Department"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
