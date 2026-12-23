import { useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../Api";
import Sidebar from "../components/Layout/Sidebar";
import Topbar from "../components/Layout/Topbar";
import TaskModal from "../components/common/TaskModal";

import OverviewView from "../views/OverviewView";
import TasksView from "../views/TasksView";
import TeamView from "../views/TeamView";
import ApprovalsView from "../views/ApprovalsView";
import ProjectsView from "../views/ProjectsView";
import DepartmentsView from "../views/DepartmentsView";
import CalendarView from "../views/CalendarView";
import AnalyticsView from "../views/AnalyticsView";
import AIAssistantView from "../views/AIAssistantView";
import ActivityView from "../views/ActivityView";
import ProfileSettingsView from "../views/ProfileSettingsView";

export default function Dashboard() {
  const { user, token, role, canManageTasks, isAdmin, updateUser, logout } = useAuth();

  const [activeView, setActiveView] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [taskModal, setTaskModal] = useState({ open: false, mode: "create", task: null });

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const requests = [
        api("/dashboard/stats", "GET", null, token).catch(() => null),
        api("/task/getTaskList", "GET", null, token).catch(() => []),
        api("/projects", "GET", null, token).catch(() => []),
        api("/departments", "GET", null, token).catch(() => []),
        api("/dashboard/activity", "GET", null, token).catch(() => []),
        api("/dashboard/notifications", "GET", null, token).catch(() => []),
      ];

      if (canManageTasks) {
        requests.push(api("/users", "GET", null, token).catch(() => []));
        requests.push(api("/users/managers", "GET", null, token).catch(() => []));
      }

      const [
        statsData,
        tasksData,
        projectsData,
        deptsData,
        logsData,
        notifData,
        usersData,
        managersData,
      ] = await Promise.all(requests);

      if (statsData) setStats(statsData);
      if (Array.isArray(tasksData)) setTasks(tasksData);
      if (Array.isArray(projectsData)) setProjects(projectsData);
      if (Array.isArray(deptsData)) setDepartments(deptsData);
      if (Array.isArray(logsData)) setActivityLogs(logsData);
      if (Array.isArray(notifData)) setNotifications(notifData);
      if (Array.isArray(usersData)) setMembers(usersData);
      if (Array.isArray(managersData)) setManagers(managersData);
    } finally {
      setLoading(false);
    }
  }, [token, canManageTasks]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleOpenCreateTask = () => {
    setTaskModal({ open: true, mode: "create", task: null });
  };

  const handleOpenTask = (task) => {
    setTaskModal({ open: true, mode: "edit", task });
  };

  const handleQuickStatusChange = async (taskId, status) => {
    try {
      const updated = await api(`/task/${taskId}`, "PUT", { status }, token);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      api("/dashboard/stats", "GET", null, token).then(setStats).catch(() => {});
    } catch (err) {
      alert(err.message);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api(`/dashboard/notifications/${id}/read`, "PATCH", null, token);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await api("/dashboard/notifications/read-all", "PATCH", null, token);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {}
  };

  const pendingApprovalCount = tasks.filter(
    (t) => t.status === "review" || t.approvalStatus === "pending"
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Sidebar
        role={role}
        activeView={activeView}
        onSelect={setActiveView}
        onCreateTask={handleOpenCreateTask}
        onLogout={logout}
        pendingApprovalCount={pendingApprovalCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Topbar
          user={user}
          activeView={activeView}
          canManageTasks={canManageTasks}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onCreateTask={handleOpenCreateTask}
          onNavigate={setActiveView}
          notifications={notifications}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-3" />
              <p className="text-sm font-medium">Loading your workspace…</p>
            </div>
          ) : (
            <>
              {activeView === "overview" && (
                <OverviewView
                  role={role}
                  user={user}
                  stats={stats}
                  tasks={tasks}
                  onNavigate={setActiveView}
                  onOpenTask={handleOpenTask}
                  onCreateTask={handleOpenCreateTask}
                />
              )}

              {activeView === "tasks" && (
                <TasksView
                  tasks={tasks}
                  projects={projects}
                  canManageTasks={canManageTasks}
                  onOpenTask={handleOpenTask}
                  onCreateTask={handleOpenCreateTask}
                  onQuickStatusChange={handleQuickStatusChange}
                />
              )}

              {activeView === "team" && canManageTasks && (
                <TeamView
                  role={role}
                  token={token}
                  members={members}
                  managers={managers}
                  departments={departments}
                  onRefresh={loadAll}
                />
              )}

              {activeView === "approvals" && canManageTasks && (
                <ApprovalsView
                  token={token}
                  tasks={tasks}
                  onOpenTask={handleOpenTask}
                  onRefresh={loadAll}
                />
              )}

              {activeView === "projects" && (
                <ProjectsView
                  token={token}
                  role={role}
                  projects={projects}
                  managers={managers}
                  departments={departments}
                  onRefresh={loadAll}
                />
              )}

              {activeView === "departments" && isAdmin && (
                <DepartmentsView
                  token={token}
                  departments={departments}
                  managers={managers}
                  onRefresh={loadAll}
                />
              )}

              {activeView === "calendar" && (
                <CalendarView tasks={tasks} onOpenTask={handleOpenTask} />
              )}

              {activeView === "analytics" && (
                <AnalyticsView role={role} stats={stats} tasks={tasks} />
              )}

              {activeView === "ai" && (
                <AIAssistantView
                  token={token}
                  canManageTasks={canManageTasks}
                  onRefreshTasks={loadAll}
                />
              )}

              {activeView === "activity" && <ActivityView logs={activityLogs} />}

              {activeView === "profile" && (
                <ProfileSettingsView user={user} token={token} onUserUpdated={updateUser} />
              )}
            </>
          )}
        </main>
      </div>

      <TaskModal
        open={taskModal.open}
        mode={taskModal.mode}
        task={taskModal.task}
        token={token}
        user={user}
        canManageTasks={canManageTasks}
        teamMembers={members}
        projects={projects}
        onClose={() => setTaskModal({ open: false, mode: "create", task: null })}
        onSaved={() => loadAll()}
        onDeleted={() => loadAll()}
      />
    </div>
  );
}
