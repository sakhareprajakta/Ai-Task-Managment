import { useState } from "react";
import {
  Sparkles,
  ListChecks,
  AlertTriangle,
  CalendarClock,
  FileText,
  TrendingUp,
  Loader2,
  Plus,
  Copy,
  Check,
} from "lucide-react";
import { api } from "../Api";
import { PriorityBadge } from "../components/common/Badge";
import { useToast } from "../components/common/Toast";

export default function AIAssistantView({ token, canManageTasks, onRefreshTasks }) {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loadingTool, setLoadingTool] = useState("");
  const [breakdown, setBreakdown] = useState(null);
  const [priorityResult, setPriorityResult] = useState(null);
  const [insightResult, setInsightResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const runBreakdown = async () => {
    if (!title.trim()) return;
    setLoadingTool("breakdown");
    try {
      const data = await api("/task/ai/breakdown", "POST", { title, description: desc }, token);
      setBreakdown(data);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingTool("");
    }
  };

  const runPriority = async () => {
    if (!title.trim()) return;
    setLoadingTool("priority");
    try {
      const data = await api(
        "/task/ai/prioritize",
        "POST",
        { title, description: desc, dueDate: dueDate || null },
        token
      );
      setPriorityResult(data);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingTool("");
    }
  };

  const saveBreakdownAsTask = async () => {
    if (!breakdown || !title.trim()) return;
    setLoadingTool("save");
    try {
      await api(
        "/task/createTask",
        "POST",
        {
          taskTitle: title.trim(),
          taskDesc: desc || breakdown.summary,
          priority: priorityResult?.priority || "medium",
          dueDate: dueDate || null,
          estimatedHours: priorityResult?.estimatedHours || null,
          subtasks: breakdown.subtasks,
        },
        token
      );
      showToast("Task created with all AI subtasks!", "success");
      await onRefreshTasks?.();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingTool("");
    }
  };

  const runInsight = async (mode) => {
    setLoadingTool(mode);
    setCopied(false);
    try {
      const data = await api("/task/ai/insights", "POST", { mode }, token);
      setInsightResult(data);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoadingTool("");
    }
  };

  const copyInsight = () => {
    if (!insightResult?.content) return;
    navigator.clipboard?.writeText(insightResult.content);
    setCopied(true);
    showToast("Copied AI output to clipboard", "info");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="card p-6 bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-700 border-0 text-white shadow-lg shadow-indigo-600/15">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Gemini AI Assistant</h2>
            <p className="mt-1 text-sm text-indigo-100 max-w-2xl">
              Break large goals into actionable subtasks, estimate priority and hours, detect
              delivery risks, plan your workday, and generate executive reports — all with human
              approval before finalizing.
            </p>
          </div>
        </div>
      </div>

      {/* Quick AI Insight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            id: "summary",
            title: "Performance Summary",
            desc: "Executive pulse on completion & velocity",
            icon: TrendingUp,
            tone: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
          },
          {
            id: "risks",
            title: "Risk Detection",
            desc: "Spot overdue or blocked deliverables",
            icon: AlertTriangle,
            tone: "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",
          },
          {
            id: "planner",
            title: "AI Daily Planner",
            desc: "Time-blocked schedule for today",
            icon: CalendarClock,
            tone: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
          },
          {
            id: "report",
            title: "Weekly Report",
            desc: "Auto-draft status update for stakeholders",
            icon: FileText,
            tone: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
          },
        ].map((tool) => {
          const Icon = tool.icon;
          const isLoading = loadingTool === tool.id;
          const isActive = insightResult?.mode === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => runInsight(tool.id)}
              disabled={Boolean(loadingTool)}
              className={`card p-5 text-left hover:shadow-card-hover transition disabled:opacity-60 ${
                isActive
                  ? "border-indigo-500 ring-2 ring-indigo-500/20"
                  : "hover:border-indigo-300 dark:hover:border-indigo-700"
              }`}
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl mb-3 ${tool.tone}`}>
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{tool.title}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{tool.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Insight output */}
      {insightResult && (
        <div className="card p-6 border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/30 dark:bg-indigo-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              AI {insightResult.mode} Output
            </h3>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-800/70 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                {insightResult.source === "gemini" ? "Gemini Live" : "Smart Heuristic Fallback"}
              </span>
              <button
                type="button"
                onClick={copyInsight}
                className="btn-secondary py-1 px-2.5 text-[11px]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="whitespace-pre-line text-sm text-slate-800 dark:text-slate-100 leading-relaxed bg-white dark:bg-slate-900 rounded-xl border border-indigo-100 dark:border-slate-800 p-4">
            {insightResult.content}
          </div>
        </div>
      )}

      {/* AI Task Breakdown & Smart Priority Workbench */}
      <div className="card p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            AI Task Breakdown & Smart Prioritizer
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Enter a task title (e.g. &ldquo;Develop an employee management module&rdquo;) to generate
            subtasks, hours, and recommended priority.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label htmlFor="ai-task-title" className="label-text">
              Task Title
            </label>
            <input
              id="ai-task-title"
              type="text"
              className="input-field"
              placeholder="Develop an employee management module"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="ai-due-date" className="label-text">
              Target Due Date (optional)
            </label>
            <input
              id="ai-due-date"
              type="date"
              className="input-field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="ai-task-desc" className="label-text">
              Context / Description (optional)
            </label>
            <textarea
              id="ai-task-desc"
              rows={2}
              className="input-field resize-y"
              placeholder="Include key technical requirements, audience, or constraints…"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={runBreakdown}
            disabled={!title.trim() || Boolean(loadingTool)}
            className="btn-primary text-xs"
          >
            {loadingTool === "breakdown" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ListChecks className="h-4 w-4" />
            )}
            Generate Task Breakdown
          </button>
          <button
            type="button"
            onClick={runPriority}
            disabled={!title.trim() || Boolean(loadingTool)}
            className="btn-secondary text-xs"
          >
            {loadingTool === "priority" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            )}
            Recommend Priority & Hours
          </button>
        </div>

        {priorityResult && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Recommended Priority:
                </span>
                <PriorityBadge priority={priorityResult.priority} />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 ml-2">
                  Est. {priorityResult.estimatedHours} hour(s)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{priorityResult.reason}</p>
            </div>
          </div>
        )}

        {breakdown && (
          <div className="rounded-2xl border border-indigo-100 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/20 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Generated Subtask Plan
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">{breakdown.summary}</p>
              </div>
              {canManageTasks && (
                <button
                  type="button"
                  onClick={saveBreakdownAsTask}
                  disabled={loadingTool === "save"}
                  className="btn-primary text-xs py-2"
                >
                  {loadingTool === "save" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Create Task with Subtasks
                </button>
              )}
            </div>

            <ol className="space-y-2">
              {breakdown.subtasks.map((s, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-4 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {idx + 1}
                    </span>
                    <span className="text-slate-800 dark:text-slate-100">{s.title}</span>
                  </span>
                  <span className="text-xs font-medium text-slate-400 shrink-0">
                    ~{s.estimatedHours}h
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
