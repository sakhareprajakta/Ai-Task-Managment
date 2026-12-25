import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Zap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Users,
  Sparkles,
  Loader2,
  KeyRound,
  CheckCircle2,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { api } from "../Api";
import Modal from "../components/common/Modal";

export default function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = Boolean(location.state?.registered);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot / Reset password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState("request"); // request | reset
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [forgotMsg, setForgotMsg] = useState({ type: "", text: "" });
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setForgotMsg({ type: "", text: "" });
    if (!forgotEmail.trim()) {
      setForgotMsg({ type: "error", text: "Enter your registered email address." });
      return;
    }
    setForgotLoading(true);
    try {
      const res = await api("/auth/forgot-password", "POST", { email: forgotEmail });
      if (res.resetToken) {
        setResetToken(res.resetToken);
      }
      setForgotStep("reset");
      setForgotMsg({
        type: "success",
        text: res.note || res.message,
      });
    } catch (err) {
      setForgotMsg({ type: "error", text: err.message });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleCompleteReset = async (e) => {
    e.preventDefault();
    setForgotMsg({ type: "", text: "" });
    if (!resetToken.trim() || newPwd.length < 6) {
      setForgotMsg({
        type: "error",
        text: "Provide the reset token and a password (min 6 chars).",
      });
      return;
    }
    setForgotLoading(true);
    try {
      const res = await api("/auth/reset-password", "POST", {
        token: resetToken.trim(),
        newPassword: newPwd,
      });
      setForgotMsg({ type: "success", text: res.message });
      setEmail(forgotEmail);
      setTimeout(() => {
        setForgotOpen(false);
        setForgotStep("request");
        setNewPwd("");
      }, 1500);
    } catch (err) {
      setForgotMsg({ type: "error", text: err.message });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setLoading(true);
    try {
      const data = await api("/auth/login", "POST", { email, password });
      login(data.token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#0F172A] text-white p-12 flex-col justify-between relative overflow-hidden">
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
            Manage teams, tasks, and approvals with{" "}
            <span className="text-indigo-400">Gemini AI.</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed max-w-md">
            Purpose-built role dashboards for Admins, Managers, and Employees — with smart task
            breakdown, real-time analytics, and strict backend access control.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: ShieldCheck,
                title: "Role-Based Security",
                desc: "Admin, Manager & Employee permissions enforced on every API.",
              },
              {
                icon: Users,
                title: "Team & Approval Workflows",
                desc: "Managers track workload, approve completions, and guide teams.",
              },
              {
                icon: Sparkles,
                title: "Built-In AI Assistant",
                desc: "Task breakdown, priority estimation, risk detection, and reports.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          © {new Date().getFullYear()} TaskFlow AI Workspace
        </p>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 relative">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">TaskFlow</span>
          </div>

          <div className="card p-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Sign in to access your workspace
            </p>

            {justRegistered && !error && (
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Account created successfully! Sign in to continue.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="label-text">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    required
                    spellCheck={false}
                    autoComplete="username"
                    enterKeyHint="next"
                    className="input-field pl-10"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="label-text mb-0">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setForgotStep("request");
                      setForgotMsg({ type: "", text: "" });
                      setForgotOpen(true);
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    name="password"
                    type={showPwd ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    enterKeyHint="done"
                    className="input-field pl-10 pr-10"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Sign In <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              New to TaskFlow?{" "}
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
              >
                Create an account
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Forgot / Reset Password Modal (Accessible <dialog>) */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title={forgotStep === "request" ? "Forgot Password" : "Set New Password"}
        icon={KeyRound}
        maxWidth="max-w-md"
      >
        <div className="p-6 space-y-4">
          {forgotMsg.text && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                forgotMsg.type === "error"
                  ? "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300"
                  : "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {forgotMsg.text}
            </div>
          )}

          {forgotStep === "request" ? (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter your email address to generate a secure 15-minute password reset token.
              </p>
              <div>
                <label htmlFor="forgot-email" className="label-text">
                  Account Email
                </label>
                <input
                  id="forgot-email"
                  name="forgot-email"
                  type="email"
                  required
                  autoFocus
                  className="input-field"
                  placeholder="you@company.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={forgotLoading} className="btn-primary">
                  {forgotLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Request Reset
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCompleteReset} className="space-y-4">
              <div>
                <label htmlFor="reset-token" className="label-text">
                  Reset Token
                </label>
                <input
                  id="reset-token"
                  name="reset-token"
                  type="text"
                  required
                  className="input-field font-mono text-xs"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="reset-new-password" className="label-text">
                  New Password
                </label>
                <input
                  id="reset-new-password"
                  name="new-password"
                  type="password"
                  required
                  minLength={6}
                  className="input-field"
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForgotStep("request")}
                  className="btn-secondary"
                >
                  Back
                </button>
                <button type="submit" disabled={forgotLoading} className="btn-primary">
                  {forgotLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Reset Password
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
}
