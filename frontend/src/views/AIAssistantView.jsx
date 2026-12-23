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
} from "lucide-react";
import { api } from "../Api";
import { PriorityBadge } from "../components/common/Badge";

export default function AIAssistantView({ token, canManageTasks, onRefreshTasks }) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loadingTool, setLoadingTool] = useState("");
  const [breakdown, setBreakdown] = useState(null);
  const [priorityResult, setPriorityResult] = useState(null);
  const [insightResult, setInsightResult] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");

  const runBreakdown = async () => {
    if (!title.trim()) return;
    setLoadingTool("breakdown");
    setSavedMsg("");
    try {
      const data = await api("/task/ai/breakdown", "POST", { title, description: desc }, token);
      setBreakdown(data);
    } catch (err) {
      alert(err.message);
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
      alert(err.message);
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
      setSavedMsg("Task created with all AI subtasks!");
      await onRefreshTasks?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setLoadingTool("");
    }
  };

  const runInsight = async (mode) => {
    setLoadingTool(mode);
    try {
      const data = await api("/task/ai/insights", "POST", { mode }, token);
      setInsightResult(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoadingTool("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6 bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-700 border-0 text-white">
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
            tone: "bg-indigo-50 text-indigo-600",
          },
          {
            id: "risks",
            title: "Risk Detection",
            desc: "Spot overdue or blocked deliverables",
            icon: AlertTriangle,
            tone: "bg-rose-50 text-rose-600",
          },
          {
            id: "planner",
            title: "AI Daily Planner",
            desc: "Time-blocked schedule for today",
            icon: CalendarClock,
            tone: "bg-amber-50 text-amber-600",
          },
          {
            id: "report",
            title: "Weekly Report",
            desc: "Auto-draft status update for stakeholders",
            icon: FileText,
            tone: "bg-emerald-50 text-emerald-600",
          },
        ].map((tool) => {
          const Icon = tool.icon;
          const isLoading = loadingTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => runInsight(tool.id)}
              disabled={Boolean(loadingTool)}
              className="card p-5 text-left hover:shadow-card-hover hover:border-indigo-200 transition disabled:opacity-60"
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl mb-3 ${tool.tone}`}>
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
              </div>
              <p className="text-sm font-bold text-slate-900">{tool.title}</p>
              <p className="mt-1 text-xs text-slate-500">{tool.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Insight output */}
      {insightResult && (
        <div className="card p-6 border-indigo-200 bg-indigo-50/30">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              AI {insightResult.mode} Output
            </h3>
            <span className="rounded-full bg-white border border-indigo-100 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600">
              {insightResult.source === "gemini" ? "Gemini Live" : "Smart Heuristic Fallback"}
            </span>
          </div>
          <div className="whitespace-pre-line text-sm text-slate-800 leading-relaxed bg-white rounded-xl border border-indigo-100 p-4">
            {insightResult.content}
          </div>
        </div>
      )}

      {/* AI Task Breakdown & Smart Priority Workbench */}
      <div className="card p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-indigo-600" />
            AI Task Breakdown & Smart Prioritizer
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter a task title (e.g. &ldquo;Develop an employee management module&rdquo;) to generate
            subtasks, hours, and recommended priority.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label className="label-text">Task Title</label>
            <input
              type="text"
              className="input-field"
              placeholder="Develop an employee management module"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Target Due Date (optional)</label>
            <input
              type="date"
              className="input-field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="lg:col-span-3">
            <label className="label-text">Context / Description (optional)</label>
            <textarea
              rows={2}
              className="input-field resize-none"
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
              <Sparkles className="h-4 w-4 text-violet-600" />
            )}
            Recommend Priority & Hours
          </button>
        </div>

        {priorityResult && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Recommended Priority:</span>
                <PriorityBadge priority={priorityResult.priority} />
                <span className="text-xs font-semibold text-slate-700 ml-2">
                  Est. {priorityResult.estimatedHours} hour(s)
                </span>
              </div>
              <p className="text-xs text-slate-600">{priorityResult.reason}</p>
            </div>
          </div>
        )}

        {breakdown && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Generated Subtask Plan</h4>
                <p className="text-xs text-slate-600">{breakdown.summary}</p>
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

            {savedMsg && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {savedMsg}
              </p>
            )}

            <ol className="space-y-2">
              {breakdown.subtasks.map((s, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white border border-slate-200/80 px-4 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {idx + 1}
                    </span>
                    <span className="text-slate-800">{s.title}</span>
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
