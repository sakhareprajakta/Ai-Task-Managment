import { useState } from "react";
import { UserPlus, Trash2, X, Loader2, Shield, Users, Search, Edit3, KeyRound, Copy, RefreshCw, Check } from "lucide-react";
import Avatar from "../components/common/Avatar";
import { RoleBadge } from "../components/common/Badge";
import { api } from "../Api";

export default function TeamView({
  role,
  token,
  members = [],
  managers = [],
  departments = [],
  onRefresh,
}) {
  const isAdmin = role === "admin";
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPwd, setResetPwd] = useState("");
  const [resetMsg, setResetMsg] = useState({ type: "", text: "" });
  const [copied, setCopied] = useState(false);

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    let out = "";
    for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setResetPwd(out);
    setCopied(false);
  };

  const openResetPassword = (member) => {
    setResetTarget(member);
    setResetMsg({ type: "", text: "" });
    setCopied(false);
    generatePassword();
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetPwd.length < 6) {
      setResetMsg({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    setSaving(true);
    setResetMsg({ type: "", text: "" });
    try {
      const res = await api(
        `/users/${resetTarget._id}/reset-password`,
        "PUT",
        { newPassword: resetPwd },
        token
      );
      setResetMsg({ type: "success", text: `${res.message}. Copy and share it securely.` });
    } catch (err) {
      setResetMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
    department: "General",
    managerId: "",
    skills: "",
    isActive: true,
  });

  const openCreate = (presetRole = "user") => {
    setEditing(null);
    setError("");
    setForm({
      name: "",
      email: "",
      password: "",
      role: presetRole,
      department: departments[0]?.name || "Engineering",
      managerId: "",
      skills: "",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setError("");
    setForm({
      name: member.name,
      email: member.email,
      password: "",
      role: member.role,
      department: member.department || "General",
      managerId: member.managerId?._id || member.managerId || "",
      skills: member.skills || "",
      isActive: member.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (editing) {
        await api(
          `/users/${editing._id}`,
          "PUT",
          {
            name: form.name,
            role: form.role,
            department: form.department,
            managerId: form.role === "user" ? form.managerId || null : null,
            skills: form.skills,
            isActive: form.isActive,
          },
          token
        );
      } else {
        if (!form.name || !form.email || !form.password) {
          throw new Error("Name, email, and password are required.");
        }
        await api(
          "/users",
          "POST",
          {
            ...form,
            managerId: form.role === "user" ? form.managerId || null : null,
          },
          token
        );
      }
      setModalOpen(false);
      await onRefresh?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Remove ${member.name} from the organization?`)) return;
    try {
      await api(`/users/${member._id}`, "DELETE", null, token);
      await onRefresh?.();
    } catch (err) {
      alert(err.message);
    }
  };

  const filtered = members.filter((m) => {
    if (roleFilter !== "all" && m.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.name?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.department?.toLowerCase().includes(q) ||
        m.skills?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              className="input-field pl-9 py-2"
              placeholder="Search name, email, skills…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && (
            <select
              className="input-field w-auto py-2"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="manager">Managers</option>
              <option value="user">Employees</option>
              <option value="admin">Admins</option>
            </select>
          )}
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => openCreate("manager")} className="btn-secondary py-2 text-xs">
              <Shield className="h-4 w-4 text-indigo-600" /> Add Manager
            </button>
            <button type="button" onClick={() => openCreate("user")} className="btn-primary py-2 text-xs">
              <UserPlus className="h-4 w-4" /> Add Employee
            </button>
          </div>
        )}
      </div>

      {/* Team Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              {isAdmin ? "Organization Directory" : "My Assigned Team"}
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
              {filtered.length}
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                {isAdmin && <th className="px-4 py-3">Manager</th>}
                <th className="px-4 py-3 text-center">Assigned</th>
                <th className="px-4 py-3 text-center">Completed</th>
                <th className="px-4 py-3 text-center">Pending</th>
                <th className="px-4 py-3 text-right">Performance</th>
                {isAdmin && <th className="px-6 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 7} className="px-6 py-12 text-center text-sm text-slate-400">
                    {isAdmin
                      ? "No team members yet. Create a Manager or Employee above."
                      : "No employees are currently assigned to you. Ask your Admin to assign team members."}
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const s = m.stats || { assigned: 0, completed: 0, pending: 0, performance: 0 };
                  return (
                    <tr key={m._id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.name} color={m.avatarColor} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {m.name}
                              {m.isActive === false && (
                                <span className="ml-2 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">
                                  Inactive
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-400">{m.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <RoleBadge role={m.role} />
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {m.department || "General"}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {m.role === "user" ? m.managerId?.name || "— Unassigned —" : "—"}
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-center font-medium text-slate-700">
                        {s.assigned}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-emerald-600">
                        {s.completed}
                      </td>
                      <td className="px-4 py-3.5 text-center font-medium text-amber-600">
                        {s.pending}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-2 w-16 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                s.performance >= 75
                                  ? "bg-emerald-500"
                                  : s.performance >= 45
                                    ? "bg-indigo-500"
                                    : "bg-amber-500"
                              }`}
                              style={{ width: `${s.performance}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-800 w-9 text-right">
                            {s.performance}%
                          </span>
                        </div>
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openResetPassword(m)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition"
                              title="Reset password"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(m)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition"
                              title="Edit user"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(m)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                              title="Delete user"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit User Modal (Admin only) */}
      {modalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? "Edit Team Member" : `Create ${form.role === "manager" ? "Manager" : "Employee"}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Full Name *</label>
                  <input
                    type="text"
                    className="input-field"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label-text">Role *</label>
                  <select
                    className="input-field"
                    value={form.role}
                    onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                  >
                    <option value="user">Employee</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              {!editing && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label-text">Email *</label>
                    <input
                      type="email"
                      className="input-field"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="label-text">Temporary Password *</label>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="Min 6 chars"
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Department</label>
                  <input
                    type="text"
                    className="input-field"
                    list="dept-options"
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  />
                  <datalist id="dept-options">
                    {departments.map((d) => (
                      <option key={d._id} value={d.name} />
                    ))}
                  </datalist>
                </div>
                {form.role === "user" && (
                  <div>
                    <label className="label-text">Assign to Manager</label>
                    <select
                      className="input-field"
                      value={form.managerId}
                      onChange={(e) => setForm((p) => ({ ...p, managerId: e.target.value }))}
                    >
                      <option value="">— No Manager —</option>
                      {managers.map((mgr) => (
                        <option key={mgr._id} value={mgr._id}>
                          {mgr.name} ({mgr.department})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="label-text">Skills</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="React, Node.js, MongoDB, UI/UX…"
                  value={form.skills}
                  onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))}
                />
              </div>

              {editing && (
                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Account Active
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Save Changes" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Reset Password Modal */}
      {resetTarget && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setResetTarget(null)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Reset User Password</h3>
              </div>
              <button type="button" onClick={() => setResetTarget(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <p className="text-xs text-slate-500">
                Set a new temporary password for <strong className="text-slate-800">{resetTarget.name}</strong> ({resetTarget.email}). They will be notified in-app.
              </p>
              {resetMsg.text && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    resetMsg.type === "error"
                      ? "bg-rose-50 border-rose-200 text-rose-700"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}
                >
                  {resetMsg.text}
                </div>
              )}
              <div>
                <label className="label-text">New Temporary Password</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="input-field font-mono text-xs"
                    value={resetPwd}
                    onChange={(e) => {
                      setResetPwd(e.target.value);
                      setCopied(false);
                    }}
                  />
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="btn-secondary px-3"
                    title="Generate strong password"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(resetPwd);
                      setCopied(true);
                    }}
                    className="btn-secondary px-3"
                    title="Copy password"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setResetTarget(null)} className="btn-secondary">
                  Close
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Reset Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
