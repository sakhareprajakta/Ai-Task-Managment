import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Zap,
  User,
  Mail,
  Lock,
  Building2,
  ArrowRight,
  Loader2,
  Shield,
  Users,
  UserCheck,
} from "lucide-react";
import { api } from "../Api";

const ROLE_OPTIONS = [
  {
    id: "user",
    label: "Employee",
    desc: "Own tasks, progress & calendar",
    icon: UserCheck,
  },
  {
    id: "manager",
    label: "Manager",
    desc: "Manage team, assign & approve",
    icon: Users,
  },
  {
    id: "admin",
    label: "Admin",
    desc: "Full organization control",
    icon: Shield,
  },
];

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
    role: "user",
  });
  const [departments, setDepartments] = useState([]);
  const [useCustomDept, setUseCustomDept] = useState(false);
  const [customDept, setCustomDept] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api("/departments/public")
      .then((list) => {
        if (Array.isArray(list)) setDepartments(list);
      })
      .catch(() => {});
  }, []);

  const selectedRole = ROLE_OPTIONS.find((r) => r.id === form.role) || ROLE_OPTIONS[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.email || !form.password) {
      setError("Please fill in all required fields.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    const finalDepartment = useCustomDept ? customDept.trim() : form.department.trim();
    if (!finalDepartment) {
      setError("Please select or enter a department.");
      return;
    }

    setLoading(true);
    try {
      await api("/auth/register", "POST", { ...form, department: finalDepartment });
      navigate("/", { state: { registered: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">TaskFlow</span>
        </div>

        <div className="card p-8">
          <h2 className="text-2xl font-bold text-slate-900">Create your account</h2>
          <p className="mt-1 text-sm text-slate-500">Choose your role to join your workspace</p>

          {error && (
            <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Role Selection */}
            <div>
              <label className="label-text">Join As</label>
              <div className="grid grid-cols-3 gap-2.5">
                {ROLE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = form.role === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, role: opt.id }))}
                      className={`flex flex-col items-center text-center rounded-xl border p-3 transition ${
                        active
                          ? "border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-2 ring-indigo-500/15"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-lg mb-2 ${
                          active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold">{opt.label}</span>
                      <span className="mt-0.5 text-[10px] leading-tight text-slate-500">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Your account will strictly have{" "}
                <strong className="text-indigo-700">{selectedRole.label}</strong> permissions
                enforced on the backend.
              </p>
            </div>

            <div>
              <label className="label-text">Full Name</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  className="input-field pl-10"
                  placeholder="Prajakta Sakhare"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Work Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  autoComplete="email"
                  className="input-field pl-10"
                  placeholder="prajakta@company.com"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Department</label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                {departments.length > 0 && !useCustomDept ? (
                  <select
                    className="input-field pl-10"
                    value={form.department}
                    onChange={(e) => {
                      if (e.target.value === "__custom__") {
                        setUseCustomDept(true);
                        setForm((p) => ({ ...p, department: "" }));
                      } else {
                        setForm((p) => ({ ...p, department: e.target.value }));
                      }
                    }}
                  >
                    <option value="">— Select department —</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                    <option value="__custom__">+ Other (enter custom department)</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    className="input-field pl-10"
                    placeholder="Enter your department name…"
                    value={useCustomDept ? customDept : form.department}
                    onChange={(e) =>
                      useCustomDept
                        ? setCustomDept(e.target.value)
                        : setForm((p) => ({ ...p, department: e.target.value }))
                    }
                  />
                )}
              </div>
              {departments.length > 0 && useCustomDept && (
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomDept(false);
                    setCustomDept("");
                  }}
                  className="mt-1.5 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  ← Choose from existing departments
                </button>
              )}
            </div>

            <div>
              <label className="label-text">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  autoComplete="new-password"
                  className="input-field pl-10"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Join as {selectedRole.label} <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/")}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
