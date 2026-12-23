import { useState } from "react";
import { Building2, Plus, Trash2, Users, X, Loader2 } from "lucide-react";
import Avatar from "../components/common/Avatar";
import { api } from "../Api";

export default function DepartmentsView({ token, departments = [], managers = [], onRefresh }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", managerId: "" });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Department name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api("/departments", "POST", form, token);
      setModalOpen(false);
      setForm({ name: "", description: "", managerId: "" });
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    try {
      await api(`/departments/${dept._id}`, "DELETE", null, token);
      await onRefresh?.();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Department Management</h2>
          <p className="text-xs text-slate-500">Structure your organization into clear departments and assign department heads.</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Add Department
        </button>
      </div>

      {departments.length === 0 ? (
        <div className="card py-16 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-700">No departments created yet</p>
          <p className="mt-1 text-xs text-slate-500">Add Engineering, Design, Marketing, or HR to organize your teams.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {departments.map((d) => (
            <div key={d._id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(d)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <h3 className="text-base font-bold text-slate-900">{d.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{d.description || "Core organizational unit."}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">New Department</h3>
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
                <label className="label-text">Department Name *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Engineering"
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
              <div>
                <label className="label-text">Department Manager</label>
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
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
