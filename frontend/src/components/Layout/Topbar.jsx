import { useState, useRef, useEffect } from "react";
import { Menu, Bell, Plus, CheckCheck, Sparkles, Search, Sun, Moon } from "lucide-react";
import Avatar from "../common/Avatar";
import { RoleBadge } from "../common/Badge";
import { useTheme } from "../../context/ThemeContext";

const VIEW_TITLES = {
  overview: "Dashboard Overview",
  team: "Team Management",
  departments: "Departments",
  projects: "Projects",
  tasks: "Tasks & Board",
  approvals: "Task Approvals",
  calendar: "Calendar Schedule",
  analytics: "Analytics & Reports",
  ai: "AI Assistant",
  activity: "Activity Logs",
  profile: "Profile & Settings",
};

export default function Topbar({
  user,
  activeView,
  canManageTasks,
  onOpenMobileMenu,
  onCreateTask,
  onOpenSearch,
  onNavigate,
  notifications = [],
  onMarkRead,
  onMarkAllRead,
}) {
  const { theme, toggleTheme } = useTheme();
  const [notifOpen, setNotifOpen] = useState(false);
  const popRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handler = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const keyHandler = (e) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", keyHandler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", keyHandler);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold text-slate-900 dark:text-white">
            {VIEW_TITLES[activeView] || "Dashboard"}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Global Quick Jump / Search */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          aria-label="Quick search"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Quick jump…</span>
          <kbd className="hidden lg:inline-flex items-center rounded bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 border border-slate-200 dark:border-slate-700">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("ai")}
          className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200/70 dark:border-violet-800/70 px-3 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition"
        >
          <Sparkles className="h-3.5 w-3.5" />
          AI Assist
        </button>

        {canManageTasks && (
          <button
            type="button"
            onClick={onCreateTask}
            className="btn-primary py-2 px-3.5 text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Task</span>
          </button>
        )}

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={popRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-expanded={notifOpen}
            aria-haspopup="true"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden z-40">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Notifications {unreadCount > 0 && `(${unreadCount})`}
                </h3>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400">
                    You&apos;re all caught up!
                  </p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => onMarkRead?.(n._id)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition ${
                        !n.isRead ? "bg-indigo-50/40 dark:bg-indigo-950/30" : ""
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            !n.isRead ? "bg-indigo-600" : "bg-transparent"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User profile pill */}
        <button
          type="button"
          onClick={() => onNavigate("profile")}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 pl-1.5 pr-3 py-1 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
        >
          <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
          <div className="hidden sm:block text-left leading-tight">
            <p className="text-xs font-semibold text-slate-900 dark:text-white max-w-[120px] truncate">
              {user?.name}
            </p>
            <div className="mt-0.5">
              <RoleBadge role={user?.role} />
            </div>
          </div>
        </button>
      </div>
    </header>
  );
}
