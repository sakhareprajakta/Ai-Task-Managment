import { Download, TrendingUp, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";
import StatCard from "../components/common/StatCard";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../components/common/Toast";

export default function AnalyticsView({ role, stats, tasks = [] }) {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const isDark = theme === "dark";
  const gridColor = isDark ? "#1E293B" : "#E2E8F0";
  const tickColor = isDark ? "#94A3B8" : "#64748B";
  const tooltipStyle = {
    borderRadius: "12px",
    border: `1px solid ${isDark ? "#334155" : "#E2E8F0"}`,
    backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
    color: isDark ? "#F8FAFC" : "#0F172A",
    fontSize: "12px",
  };

  const kpis = stats?.kpis || {};
  const priorityBreakdown = stats?.priorityBreakdown || [];
  const weeklyProgress = stats?.weeklyProgress || [];
  const employeePerformance = stats?.employeePerformance || [];
  const departmentStats = stats?.departmentStats || [];

  const handleExportCSV = () => {
    const header = ["Title", "Status", "Priority", "Assignee", "Project", "Due Date", "Est. Hours", "Actual Hours"];
    const rows = tasks.map((t) => [
      `"${(t.taskTitle || "").replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      `"${t.assignedEmp || "Unassigned"}"`,
      `"${t.projectId?.name || ""}"`,
      t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : "",
      t.estimatedHours || "",
      t.actualHours || 0,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taskflow-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV report downloaded!", "success");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {role === "admin"
              ? "Organization Analytics"
              : role === "manager"
                ? "Team Analytics"
                : "Personal Productivity"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live metrics, completion trends, and exportable task reports.
          </p>
        </div>
        <button type="button" onClick={handleExportCSV} className="btn-secondary text-xs">
          <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Completion Rate" value={`${kpis.completionRate || 0}%`} icon={TrendingUp} tone="emerald" />
        <StatCard label="Completed Tasks" value={kpis.completedTasks || 0} icon={CheckCircle2} tone="indigo" />
        <StatCard label="In Progress" value={kpis.inProgressTasks || 0} icon={Clock} tone="sky" />
        <StatCard label="Overdue Tasks" value={kpis.overdueTasks || 0} icon={AlertTriangle} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Velocity */}
        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Weekly Task Velocity
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Created vs Completed (7 days)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyProgress}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line type="monotone" dataKey="created" name="Created" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="completed" name="Completed" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Workload by Priority
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Open vs completed tasks per priority level
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="priority" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="count" name="Open" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {role === "admin" && departmentStats.length > 0 && (
        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Department Performance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Task throughput across departments
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="assigned" name="Assigned" fill="#6366F1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {(role === "admin" || role === "manager") && employeePerformance.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Member Completion Breakdown
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Employee</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-center">Assigned</th>
                  <th className="px-4 py-3 text-center">Completed</th>
                  <th className="px-4 py-3 text-center">Pending</th>
                  <th className="px-4 py-3 text-center">Overdue</th>
                  <th className="px-6 py-3 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employeePerformance.map((e) => (
                  <tr key={e._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-3 font-semibold text-slate-900 dark:text-white">{e.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{e.department}</td>
                    <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-300">{e.assigned}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 dark:text-emerald-400 font-semibold">{e.completed}</td>
                    <td className="px-4 py-3 text-center text-amber-600 dark:text-amber-400">{e.pending}</td>
                    <td className="px-4 py-3 text-center text-rose-600 dark:text-rose-400">{e.overdue}</td>
                    <td className="px-6 py-3 text-right font-bold text-slate-900 dark:text-white">{e.performance}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
