import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Zap,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Building2,
  ArrowRight,
  Loader2,
  Shield,
  Users,
  UserCheck,
  Sparkles,
  CheckCircle2,
  Sun,
  Moon,
} from "lucide-react";
import { api } from "../Api";
import { useTheme } from "../context/ThemeContext";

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

function getStrength(pwd) {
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
}

export default function Register() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
    role: "user",
  });
  const [showPwd, setShowPwd] = useState(false);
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
  const strength = getStrength(form.password);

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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-[44%] bg-[#0F172A] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-violet-600/25 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">TaskFlow</p>
            <p className="text-[11px] uppercase tracking-widest text-indigo-300">
              AI Task Management
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Set up your role in <span className="text-indigo-400">seconds.</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-md">
            Join your department as an Employee, Manager, or Admin and collaborate with real-time
            Kanban boards, approvals, and Gemini AI insights.
          </p>

          <div className="space-y-3 pt-2">
            {[
              "Kanban, Card Grid, Table & Calendar task views",
              "AI-powered task breakdown, priority & risk alerts",
              "Granular manager approval & audit history",
            ].map((text) => (
              <div key={text} className="flex items-center gap-2.5 text-sm text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          <Sparkles className="inline h-3.5 w-3.5 mr-1 text-indigo-400" />
          Powered by Gemini AI
        </p>
      </div>

      {/* Right registration card */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 relative">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="w-full max-w-lg">
          <div className="flex items-center justify-center gap-2.5 mb-8 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              TaskFlow
            </span>
          </div>

          <div className="card p-7 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create your account
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Choose your role to join your workspace
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Role Selection */}
              <fieldset>
                <legend className="label-text">Join As</legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {ROLE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = form.role === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setForm((p) => ({ ...p, role: opt.id }))}
                        className={`flex flex-col items-center text-center rounded-xl border p-3 transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20"
                            : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-lg mb-2 ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-bold">{opt.label}</span>
                        <span className="mt-0.5 text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Your account will strictly have{" "}
                  <strong className="text-indigo-700 dark:text-indigo-400">
                    {selectedRole.label}
                  </strong>{" "}
                  permissions enforced on the backend.
                </p>
              </fieldset>

              <div>
                <label htmlFor="reg-name" className="label-text">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    className="input-field pl-10"
                    placeholder="Prajakta Sakhare"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="label-text">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    spellCheck={false}
                    autoComplete="username"
                    enterKeyHint="next"
                    className="input-field pl-10"
                    placeholder="prajakta@company.com"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-dept" className="label-text">
                  Department
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  {departments.length > 0 && !useCustomDept ? (
                    <select
                      id="reg-dept"
                      name="department"
                      required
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
                      id="reg-dept"
                      name="department"
                      type="text"
                      required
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
                    className="mt-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
                  >
                    ← Choose from existing departments
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="reg-password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="reg-password"
                    name="password"
                    type={showPwd ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    enterKeyHint="done"
                    className="input-field pl-10 pr-10"
                    placeholder="Minimum 6 characters"
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    aria-pressed={showPwd}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/")}
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
              >
                Sign in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
