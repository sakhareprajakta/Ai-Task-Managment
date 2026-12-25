import { useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Plus,
  ClipboardCheck,
  FolderKanban,
  Calendar,
  BarChart3,
  Sparkles,
  Building2,
  Activity,
  UserCircle,
  Settings,
  LogOut,
  Zap,
  X,
} from "lucide-react";
import Avatar from "../common/Avatar";

export const getNavItems = (role, pendingApprovalCount = 0) => {
  if (role === "admin") {
    return [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "team", label: "Team & Managers", icon: Users },
      { id: "departments", label: "Departments", icon: Building2 },
      { id: "projects", label: "Projects", icon: FolderKanban },
      { id: "tasks", label: "All Tasks", icon: CheckSquare },
      { id: "approvals", label: "Task Approval", icon: ClipboardCheck, badge: pendingApprovalCount },
      { id: "calendar", label: "Calendar", icon: Calendar },
      { id: "analytics", label: "Org Analytics", icon: BarChart3 },
      { id: "ai", label: "AI Assistant", icon: Sparkles },
      { id: "activity", label: "Activity Logs", icon: Activity },
      { id: "profile", label: "Profile & Settings", icon: Settings },
    ];
  }
  if (role === "manager") {
    return [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "team", label: "My Team", icon: Users },
      { id: "tasks", label: "All Tasks", icon: CheckSquare },
      { id: "approvals", label: "Task Approval", icon: ClipboardCheck, badge: pendingApprovalCount },
      { id: "projects", label: "Projects", icon: FolderKanban },
      { id: "calendar", label: "Calendar", icon: Calendar },
      { id: "analytics", label: "Team Analytics", icon: BarChart3 },
      { id: "ai", label: "AI Assistant", icon: Sparkles },
      { id: "activity", label: "Activity Logs", icon: Activity },
      { id: "profile", label: "Profile & Settings", icon: Settings },
    ];
  }
  return [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "tasks", label: "My Tasks", icon: CheckSquare },
    { id: "calendar", label: "Calendar", icon: Calendar },
    { id: "analytics", label: "My Productivity", icon: BarChart3 },
    { id: "ai", label: "AI Suggestions", icon: Sparkles },
    { id: "profile", label: "Profile & Settings", icon: UserCircle },
  ];
};

export default function Sidebar({
  role,
  user,
  activeView,
  onSelect,
  onCreateTask,
  onLogout,
  pendingApprovalCount = 0,
  mobileOpen,
  onCloseMobile,
}) {
  const items = getNavItems(role, pendingApprovalCount);
  const canCreate = role === "admin" || role === "manager";

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onCloseMobile?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const navContent = (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-300 border-r border-slate-800/80">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">TaskFlow</span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-indigo-300/80">
              AI Workspace
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Create Task CTA for Admin & Manager */}
      {canCreate && (
        <div className="px-4 pt-4">
          <button
            type="button"
            onClick={() => {
              onCreateTask?.();
              onCloseMobile?.();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/25 hover:from-indigo-500 hover:to-violet-500 transition"
          >
            <Plus className="h-4 w-4" /> Create New Task
          </button>
        </div>
      )}

      {/* Role label */}
      <div className="px-5 pt-4 pb-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          {role === "admin"
            ? "Admin Control"
            : role === "manager"
              ? "Manager Workspace"
              : "Employee Portal"}
        </span>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                onSelect(item.id);
                onCloseMobile?.();
              }}
              className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] ${
                    isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200"
                  }`}
                />
                {item.label}
              </span>
              {item.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive ? "bg-white/20 text-white" : "bg-amber-500 text-white"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Summary + Sign out */}
      <div className="p-3 border-t border-slate-800/80 space-y-2">
        {user?.name && (
          <button
            type="button"
            onClick={() => {
              onSelect("profile");
              onCloseMobile?.();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl bg-slate-800/60 px-3 py-2 text-left hover:bg-slate-800 transition"
          >
            <Avatar name={user.name} color={user.avatarColor} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user.name}</p>
              <p className="truncate text-[11px] text-slate-400">
                {user.department || "General"}
              </p>
            </div>
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-rose-400 transition"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
