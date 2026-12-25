import { useState } from "react";
import {
  UserPlus,
  Trash2,
  Loader2,
  Shield,
  Users,
  Search,
  Edit3,
  KeyRound,
  Copy,
  RefreshCw,
  Check,
} from "lucide-react";
import Avatar from "../components/common/Avatar";
import { RoleBadge } from "../components/common/Badge";
import Modal from "../components/common/Modal";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { useToast } from "../components/common/Toast";
import { api } from "../Api";

export default function TeamView({
  role,
  token,
  members = [],
  managers = [],
  departments = [],
  onRefresh,
}) {
  const { showToast } = useToast();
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
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
      showToast(`Password reset for ${resetTarget.name}`, "success");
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
        showToast("Team member updated!", "success");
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
        showToast("Team member created!", "success");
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
      await api(`/users/${deleteTarget._id}`, "DELETE", null, token);
      showToast(`Removed ${deleteTarget.name}`, "info");
      setDeleteTarget(null);
      await onRefresh?.();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setDeleting(false);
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
      <search className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              aria-label="Search team members"
              className="input-field pl-9 py-2"
              placeholder="Search name, email, skills…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && (
            <select
              aria-label="Filter by role"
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
              <Shield className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Add Manager
            </button>
            <button type="button" onClick={() => openCreate("user")} className="btn-primary py-2 text-xs">
              <UserPlus className="h-4 w-4" /> Add Employee
            </button>
          </div>
        )}
      </search>

      {/* Team Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 id="team-table-title" className="text-base font-bold text-slate-900 dark:text-white">
              {isAdmin ? "Organization Directory" : "My Assigned Team"}
            </h2>
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {filtered.length}
            </span>
          </div>
        </div>
        <div tabIndex={0} role="region" aria-labelledby="team-table-title" className="table-container max-h-[65vh]">
          <table className="w-full text-left text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3 border-b border-slate-100 dark:border-slate-700">Member</th>
                <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Role</th>
                <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Department</th>
                {isAdmin && <th className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">Manager</th>}
                <th className="px-4 py-3 text-center border-b border-slate-100 dark:border-slate-700">Assigned</th>
                <th className="px-4 py-3 text-center border-b border-slate-100 dark:border-slate-700">Completed</th>
                <th className="px-4 py-3 text-center border-b border-slate-100 dark:border-slate-700">Pending</th>
                <th className="px-4 py-3 text-right border-b border-slate-100 dark:border-slate-700">Performance</th>
                {isAdmin && <th className="px-6 py-3 text-right border-b border-slate-100 dark:border-slate-700">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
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
                    <tr key={m._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                      <th scope="row" className="px-6 py-3.5 font-normal text-left">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.name} color={m.avatarColor} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {m.name}
                              {m.isActive === false && (
                                <span className="ml-2 rounded bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                                  Inactive
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-400">{m.email}</p>
                          </div>
                        </div>
                      </th>
                      <td className="px-4 py-3.5">
                        <RoleBadge role={m.role} />
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {m.department || "General"}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                          {m.role === "user" ? m.managerId?.name || "— Unassigned —" : "—"}
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-center font-medium text-slate-700 dark:text-slate-300">
                        {s.assigned}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                        {s.completed}
                      </td>
                      <td className="px-4 py-3.5 text-center font-medium text-amber-600 dark:text-amber-400">
                        {s.pending}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-2 w-16 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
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
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 w-9 text-right">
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
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 dark:hover:bg-amber-950/60 hover:text-amber-600 dark:hover:text-amber-400 transition"
                              title="Reset password"
                              aria-label={`Reset password for ${m.name}`}
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(m)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                              title="Edit user"
                              aria-label={`Edit ${m.name}`}
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(m)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 dark:hover:text-rose-400 transition"
                              title="Delete user"
                              aria-label={`Delete ${m.name}`}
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
      <Modal
        open={modalOpen && isAdmin}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? "Edit Team Member"
            : `Create ${form.role === "manager" ? "Manager" : "Employee"}`
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="member-name" className="label-text">
                Full Name *
              </label>
              <input
                id="member-name"
                type="text"
                autoFocus
                className="input-field"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="member-role" className="label-text">
                Role *
              </label>
              <select
                id="member-role"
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
                <label htmlFor="member-email" className="label-text">
                  Email *
                </label>
                <input
                  id="member-email"
                  type="email"
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="member-pwd" className="label-text">
                  Temporary Password *
                </label>
                <input
                  id="member-pwd"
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
              <label htmlFor="member-dept" className="label-text">
                Department
              </label>
              <input
                id="member-dept"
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
                <label htmlFor="member-mgr" className="label-text">
                  Assign to Manager
                </label>
                <select
                  id="member-mgr"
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
            <label htmlFor="member-skills" className="label-text">
              Skills
            </label>
            <input
              id="member-skills"
              type="text"
              className="input-field"
              placeholder="React, Node.js, MongoDB, UI/UX…"
              value={form.skills}
              onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))}
            />
          </div>

          {editing && (
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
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
      </Modal>

      {/* Admin Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget) && isAdmin}
        onClose={() => setResetTarget(null)}
        title="Reset User Password"
        icon={KeyRound}
        iconTone="text-amber-600"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleResetPassword} className="p-6 space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Set a new temporary password for{" "}
            <strong className="text-slate-800 dark:text-slate-200">{resetTarget?.name}</strong> (
            {resetTarget?.email}). They will be notified in-app.
          </p>
          {resetMsg.text && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                resetMsg.type === "error"
                  ? "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300"
                  : "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {resetMsg.text}
            </div>
          )}
          <div>
            <label htmlFor="reset-temp-pwd" className="label-text">
              New Temporary Password
            </label>
            <div className="flex gap-2">
              <input
                id="reset-temp-pwd"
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
                aria-label="Generate strong password"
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
                aria-label="Copy password"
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
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Team Member"
        message={`Remove ${deleteTarget?.name || "this user"} from the organization?`}
        confirmLabel="Remove User"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
