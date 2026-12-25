import {
  Users,
  CheckSquare,
  Clock,
  AlertTriangle,
  TrendingUp,
  FolderKanban,
  Shield,
  ClipboardCheck,
  Sparkles,
  ArrowRight,
  Calendar,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import StatCard from "../components/common/StatCard";
import Avatar from "../components/common/Avatar";
import { StatusBadge, PriorityBadge, isOverdue, formatDate } from "../components/common/Badge";
import { useTheme } from "../context/ThemeContext";

export default function OverviewView({
  role,
  user,
  stats,
  tasks = [],
  onNavigate,
  onOpenTask,
  onCreateTask,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const gridColor = isDark ? "#1E293B" : "#E2E8F0";
  const tickColor = isDark ? "#94A3B8" : "#64748B";
  const tooltipStyle = {
    borderRadius: "12px",
    border: `1px solid ${isDark ? "#334155" : "#E2E8F0"}`,
    backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
    color: isDark ? "#F8FAFC" : "#0F172A",
    boxShadow: "0 10px 25px -5px rgba(15,23,42,0.18)",
    fontSize: "12px",
  };

  const kpis = stats?.kpis || {};
  const weeklyProgress = stats?.weeklyProgress || [];
  const statusBreakdown = (stats?.statusBreakdown || []).filter((d) => d.value > 0);
  const employeePerformance = stats?.employeePerformance || [];

  const overdueList = tasks.filter(isOverdue).slice(0, 5);
  const reviewList = tasks.filter((t) => t.status === "review").slice(0, 4);
  const upcomingList = tasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => new Date(a.dueDate || "2999-12-31") - new Date(b.dueDate || "2999-12-31"))
    .slice(0, 5);

  const completionRate = kpis.completionRate || 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="card p-6 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 border-0 text-white shadow-lg shadow-indigo-600/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-100">
              {role === "admin"
                ? "Organization Command Center"
                : role === "manager"
                  ? "Team Performance Hub"
                  : "Personal Workspace"}
            </p>
            <h2 className="text-2xl font-bold tracking-tight">
              Welcome back, {user?.name?.split(" ")[0] || "there"}
            </h2>
            <p className="text-sm text-indigo-100/90 max-w-xl">
              {role === "admin"
                ? `Overseeing ${kpis.totalEmployees || 0} employees, ${kpis.totalManagers || 0} managers, and ${kpis.totalTasks || 0} total tasks across your organization.`
                : role === "manager"
                  ? `You have ${kpis.pendingApprovalTasks || 0} task(s) awaiting approval and ${kpis.overdueTasks || 0} overdue item(s) on your team.`
                  : `You have ${kpis.activeTasks || 0} active task(s) and ${kpis.todaysTasks || 0} due today. Let's make great progress!`}
            </p>
            <div className="pt-1 flex items-center gap-3 max-w-xs">
              <div className="h-1.5 flex-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-300 transition-all duration-500"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-indigo-100">
                {completionRate}% done
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("ai")}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition"
            >
              <Sparkles className="h-4 w-4" /> AI Insights
            </button>
            {(role === "admin" || role === "manager") && (
              <button
                type="button"
                onClick={onCreateTask}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 shadow-sm transition"
              >
                + Assign Task
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      {role === "admin" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Employees"
            value={kpis.totalEmployees || 0}
            subtitle={`${kpis.totalManagers || 0} manager(s)`}
            icon={Users}
            tone="indigo"
            onClick={() => onNavigate("team")}
          />
          <StatCard
            label="Total Tasks"
            value={kpis.totalTasks || 0}
            subtitle={`${kpis.activeTasks || 0} active`}
            icon={CheckSquare}
            tone="violet"
            onClick={() => onNavigate("tasks")}
          />
          <StatCard
            label="Completed Tasks"
            value={kpis.completedTasks || 0}
            subtitle={`${completionRate}% completion rate`}
            icon={TrendingUp}
            tone="emerald"
            onClick={() => onNavigate("analytics")}
          />
          <StatCard
            label="Overdue Tasks"
            value={kpis.overdueTasks || 0}
            subtitle={`${kpis.pendingApprovalTasks || 0} awaiting review`}
            icon={AlertTriangle}
            tone="rose"
            onClick={() => onNavigate("tasks")}
          />
          <StatCard
            label="Total Managers"
            value={kpis.totalManagers || 0}
            icon={Shield}
            tone="sky"
            onClick={() => onNavigate("team")}
          />
          <StatCard
            label="Active Projects"
            value={kpis.totalProjects || 0}
            icon={FolderKanban}
            tone="indigo"
            onClick={() => onNavigate("projects")}
          />
          <StatCard
            label="In Progress"
            value={kpis.inProgressTasks || 0}
            icon={Clock}
            tone="amber"
            onClick={() => onNavigate("tasks")}
          />
          <StatCard
            label="Task Approvals"
            value={kpis.pendingApprovalTasks || 0}
            subtitle="Ready for sign-off"
            icon={ClipboardCheck}
            tone="violet"
            onClick={() => onNavigate("approvals")}
          />
        </div>
      )}

      {role === "manager" && (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard
            label="My Team"
            value={kpis.totalEmployees || 0}
            subtitle="Members"
            icon={Users}
            tone="indigo"
            onClick={() => onNavigate("team")}
          />
          <StatCard
            label="Assigned Tasks"
            value={kpis.totalTasks || 0}
            icon={CheckSquare}
            tone="violet"
            onClick={() => onNavigate("tasks")}
          />
          <StatCard
            label="Completed"
            value={kpis.completedTasks || 0}
            icon={TrendingUp}
            tone="emerald"
          />
          <StatCard
            label="In Progress"
            value={kpis.inProgressTasks || 0}
            icon={Clock}
            tone="sky"
          />
          <StatCard
            label="Overdue"
            value={kpis.overdueTasks || 0}
            icon={AlertTriangle}
            tone="rose"
          />
          <StatCard
            label="Completion Rate"
            value={`${completionRate}%`}
            subtitle={`${kpis.pendingApprovalTasks || 0} to approve`}
            icon={ClipboardCheck}
            tone="amber"
            onClick={() => onNavigate("approvals")}
          />
        </div>
      )}

      {role === "user" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="My Active Tasks"
            value={kpis.activeTasks || 0}
            subtitle={`${kpis.totalTasks || 0} total assigned`}
            icon={CheckSquare}
            tone="indigo"
            onClick={() => onNavigate("tasks")}
          />
          <StatCard
            label="Due Today"
            value={kpis.todaysTasks || 0}
            icon={Calendar}
            tone="amber"
            onClick={() => onNavigate("calendar")}
          />
          <StatCard
            label="Completed"
            value={kpis.completedTasks || 0}
            subtitle={`${completionRate}% rate`}
            icon={TrendingUp}
            tone="emerald"
          />
          <StatCard
            label="Overdue"
            value={kpis.overdueTasks || 0}
            icon={AlertTriangle}
            tone="rose"
            onClick={() => onNavigate("tasks")}
          />
        </div>
      )}

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Task Progress */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Task Progress
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tasks created vs completed over the last 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("analytics")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
            >
              Full Report <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyProgress}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorDone" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#6366F1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorDone)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Completion Overview (Donut) */}
        <div className="card p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Task Completion Overview
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            Current status distribution
          </p>
          {statusBreakdown.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              No tasks yet
            </div>
          ) : (
            <div className="h-56 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {statusBreakdown.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {completionRate}%
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Completed
                </span>
              </div>
            </div>
          )}
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(stats?.statusBreakdown || []).map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80"
              >
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-semibold text-slate-900 dark:text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Middle Row: Pending vs Completed + Team Table (for Admin/Manager) */}
      {(role === "admin" || role === "manager") && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Pending vs Completed Bar Chart */}
          <div className="card p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Employee Productivity
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Completed vs pending tasks per member
            </p>
            {employeePerformance.length === 0 ? (
              <div className="flex h-60 items-center justify-center text-sm text-slate-400">
                No team members assigned yet.
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={employeePerformance.slice(0, 7)}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: tickColor }}
                      tickFormatter={(v) => v.split(" ")[0]}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#6366F1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Bottom Team Performance Table */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {role === "admin" ? "Top Employee Performance" : "My Team Performance"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time completion rate by member
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("team")}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
              >
                View all
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-4 py-3 text-center">Assigned</th>
                    <th className="px-4 py-3 text-center">Completed</th>
                    <th className="px-4 py-3 text-center">Pending</th>
                    <th className="px-6 py-3 text-right">Performance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {employeePerformance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-400">
                        No employees found yet.
                      </td>
                    </tr>
                  ) : (
                    employeePerformance.slice(0, 6).map((emp) => (
                      <tr key={emp._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={emp.name} color={emp.avatarColor} size="sm" />
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white text-xs sm:text-sm">
                                {emp.name}
                              </p>
                              <p className="text-[11px] text-slate-400">{emp.department}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">
                          {emp.assigned}
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                          {emp.completed}
                        </td>
                        <td className="px-4 py-3 text-center font-medium text-amber-600 dark:text-amber-400">
                          {emp.pending}
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <div className="h-2 w-16 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  emp.performance >= 75
                                    ? "bg-emerald-500"
                                    : emp.performance >= 45
                                      ? "bg-indigo-500"
                                      : "bg-amber-500"
                                }`}
                                style={{ width: `${emp.performance}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 w-9 text-right">
                              {emp.performance}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Actionable Queues: Upcoming / Overdue / Pending Approval */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {role === "user" ? "Upcoming Deadlines" : "Priority & Upcoming Tasks"}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("tasks")}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
            >
              See all
            </button>
          </div>
          {upcomingList.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No pending tasks — nice work!
            </p>
          ) : (
            <div className="space-y-2.5">
              {upcomingList.map((task) => (
                <button
                  key={task._id}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3 text-left hover:bg-white dark:hover:bg-slate-800 hover:border-indigo-200 dark:hover:border-indigo-700 hover:shadow-sm transition"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {task.taskTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {task.assignedEmp || "Unassigned"} •{" "}
                      <span className={isOverdue(task) ? "text-rose-600 dark:text-rose-400 font-semibold" : ""}>
                        {formatDate(task.dueDate)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {role === "admin" || role === "manager"
                ? "Pending Approvals & Overdue"
                : "Overdue Attention"}
            </h3>
            {(role === "admin" || role === "manager") && (
              <button
                type="button"
                onClick={() => onNavigate("approvals")}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
              >
                Open Queue
              </button>
            )}
          </div>
          {reviewList.length === 0 && overdueList.length === 0 ? (
            <p className="py-8 text-center text-sm text-emerald-600 dark:text-emerald-400 font-medium">
              Everything is on schedule with zero blockers!
            </p>
          ) : (
            <div className="space-y-2.5">
              {(role === "admin" || role === "manager" ? reviewList : []).map((task) => (
                <button
                  key={`rev-${task._id}`}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/30 p-3 text-left hover:bg-amber-50 dark:hover:bg-amber-950/50 transition"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {task.taskTitle}
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Submitted by {task.assignedEmp || "Employee"} for approval
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0">
                    Review
                  </span>
                </button>
              ))}
              {overdueList.map((task) => (
                <button
                  key={`ov-${task._id}`}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-rose-200/80 dark:border-rose-800/60 bg-rose-50/50 dark:bg-rose-950/30 p-3 text-left hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {task.taskTitle}
                    </p>
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      Overdue • Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
