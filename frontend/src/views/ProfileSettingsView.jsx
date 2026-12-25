import { useState } from "react";
import { ShieldCheck, Check, X, Loader2, Save, KeyRound, Eye, EyeOff } from "lucide-react";
import Avatar from "../components/common/Avatar";
import { RoleBadge } from "../components/common/Badge";
import { useToast } from "../components/common/Toast";
import { api } from "../Api";

const PERMISSIONS = [
  { feature: "Create employees & managers", admin: true, manager: false, employee: false },
  { feature: "View all employees", admin: true, manager: false, employee: false },
  { feature: "View assigned team", admin: true, manager: true, employee: false },
  { feature: "Create & assign tasks", admin: true, manager: "Own team", employee: false },
  { feature: "Update task status", admin: true, manager: true, employee: "Own tasks" },
  { feature: "Approve completed tasks", admin: true, manager: true, employee: false },
  { feature: "View analytics", admin: "All teams", manager: "Own team", employee: "Personal" },
  { feature: "Reset user passwords", admin: true, manager: false, employee: false },
  { feature: "Delete users", admin: true, manager: false, employee: false },
];

export default function ProfileSettingsView({ user, token, onUserUpdated }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: user?.name || "",
    jobTitle: user?.jobTitle || "",
    skills: user?.skills || "",
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  // Password management state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState({ type: "", text: "" });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const updated = await api("/auth/profile", "PUT", form, token);
      onUserUpdated?.(updated);
      setMsg("Profile updated successfully.");
      showToast("Profile updated!", "success");
    } catch (err) {
      setMsg(`Error: ${err.message}`);
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: "", text: "" });

    if (!pwdForm.currentPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
      setPwdMsg({ type: "error", text: "Please fill in all password fields." });
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      setPwdMsg({ type: "error", text: "New password must be at least 6 characters." });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg({ type: "error", text: "New passwords do not match." });
      return;
    }

    setPwdSaving(true);
    try {
      const res = await api(
        "/auth/change-password",
        "PUT",
        {
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        },
        token
      );
      setPwdMsg({ type: "success", text: res.message || "Password updated successfully!" });
      showToast("Password updated!", "success");
      setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setPwdMsg({ type: "error", text: err.message });
    } finally {
      setPwdSaving(false);
    }
  };

  const getStrength = (pwd) => {
    if (!pwd) return null;
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: "Weak", color: "bg-rose-500", width: "25%" };
    if (score === 2) return { label: "Fair", color: "bg-amber-500", width: "55%" };
    if (score === 3) return { label: "Good", color: "bg-indigo-500", width: "80%" };
    return { label: "Strong", color: "bg-emerald-500", width: "100%" };
  };

  const strength = getStrength(pwdForm.newPassword);

  const renderCell = (val) => {
    if (val === true) return <Check className="mx-auto h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    if (val === false) return <X className="mx-auto h-4 w-4 text-slate-300 dark:text-slate-600" />;
    return <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">{val}</span>;
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile Card */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <Avatar name={user?.name} color={user?.avatarColor} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.name}</h2>
              <RoleBadge role={user?.role} />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
            <p className="mt-1 text-xs text-slate-400">
              Department:{" "}
              <strong className="text-slate-600 dark:text-slate-300">
                {user?.department || "General"}
              </strong>
              {user?.managerId?.name && (
                <>
                  {" "}
                  • Reports to:{" "}
                  <strong className="text-slate-600 dark:text-slate-300">
                    {user.managerId.name}
                  </strong>
                </>
              )}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="pt-6 space-y-4">
          {msg && (
            <div
              role="status"
              className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
                msg.startsWith("Error")
                  ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70"
              }`}
            >
              {msg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="label-text">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="prof-job" className="label-text">
                Job Title
              </label>
              <input
                id="prof-job"
                type="text"
                className="input-field"
                placeholder="e.g. Frontend Developer"
                value={form.jobTitle}
                onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-skills" className="label-text">
              Skills
            </label>
            <input
              id="prof-skills"
              type="text"
              className="input-field"
              placeholder="React, Node.js, Tailwind CSS, MongoDB…"
              value={form.skills}
              onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))}
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary text-xs">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </form>
      </div>

      {/* Password & Security Card */}
      <div className="card p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Password & Security
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update your account password. Changes are hashed with bcrypt on the server.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="pt-5 space-y-4">
          <input
            type="email"
            name="username"
            value={user?.email || ""}
            autoComplete="username"
            readOnly
            className="hidden"
          />

          {pwdMsg.text && (
            <div
              role="status"
              className={`rounded-xl px-4 py-2.5 text-xs font-medium border ${
                pwdMsg.type === "error"
                  ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
              }`}
            >
              {pwdMsg.text}
            </div>
          )}

          <div>
            <label htmlFor="pwd-current" className="label-text">
              Current Password
            </label>
            <div className="relative">
              <input
                id="pwd-current"
                type={showPwd.current ? "text" : "password"}
                className="input-field pr-10"
                autoComplete="current-password"
                placeholder="Enter current password"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
              />
              <button
                type="button"
                aria-pressed={showPwd.current}
                onClick={() => setShowPwd((s) => ({ ...s, current: !s.current }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Toggle current password"
              >
                {showPwd.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pwd-new" className="label-text">
                New Password
              </label>
              <div className="relative">
                <input
                  id="pwd-new"
                  type={showPwd.next ? "text" : "password"}
                  className="input-field pr-10"
                  autoComplete="new-password"
                  placeholder="Min 6 characters"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                />
                <button
                  type="button"
                  aria-pressed={showPwd.next}
                  onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Toggle new password"
                >
                  {showPwd.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {strength && (
                <div className="mt-2">
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${strength.color}`}
                      style={{ width: strength.width }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Strength:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {strength.label}
                    </span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="pwd-confirm" className="label-text">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="pwd-confirm"
                  type={showPwd.confirm ? "text" : "password"}
                  className="input-field pr-10"
                  autoComplete="new-password"
                  placeholder="Repeat new password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                />
                <button
                  type="button"
                  aria-pressed={showPwd.confirm}
                  onClick={() => setShowPwd((s) => ({ ...s, confirm: !s.confirm }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Toggle confirm password"
                >
                  {showPwd.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={pwdSaving} className="btn-primary text-xs">
            {pwdSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Update Password
          </button>
        </form>
      </div>

      {/* Role Permissions Matrix */}
      {/* <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Backend Role Permissions Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All permissions are strictly enforced on the Express API server.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3 text-left">Feature</th>
                <th className="px-4 py-3 text-center">Admin</th>
                <th className="px-4 py-3 text-center">Manager</th>
                <th className="px-4 py-3 text-center">Employee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {PERMISSIONS.map((p) => (
                <tr key={p.feature} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {p.feature}
                  </td>
                  <td className="px-4 py-3 text-center">{renderCell(p.admin)}</td>
                  <td className="px-4 py-3 text-center">{renderCell(p.manager)}</td>
                  <td className="px-4 py-3 text-center">{renderCell(p.employee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div> */}
    </div>
  );
}
