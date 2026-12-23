const Task = require("../model/Task");
const User = require("../model/User");
const Project = require("../model/Project");
const Department = require("../model/Department");
const ActivityLog = require("../model/ActivityLog");
const Notification = require("../model/Notification");

// GET /api/dashboard/stats — role-scoped KPIs & chart datasets
const getStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 86400000 - 1);

    let teamUsers = [];
    let taskFilter = {};
    let projectFilter = {};

    if (req.user.role === "admin") {
      teamUsers = await User.find({ role: { $in: ["user", "manager"] } }).select(
        "name email role department managerId avatarColor isActive"
      );
      taskFilter = {};
      projectFilter = {};
    } else if (req.user.role === "manager") {
      teamUsers = await User.find({ managerId: req.user.id, role: "user" }).select(
        "name email role department managerId avatarColor isActive"
      );
      const teamIds = teamUsers.map((u) => u._id);
      taskFilter = {
        $or: [
          { managerId: req.user.id },
          { assignedBy: req.user.id },
          { assignedTo: { $in: teamIds } },
        ],
      };
      projectFilter = {
        $or: [{ managerId: req.user.id }, { createdBy: req.user.id }],
      };
    } else {
      taskFilter = {
        $or: [
          { assignedTo: req.user.id },
          { assignedTo: null, assignedEmp: req.user.name },
        ],
      };
    }

    const [tasks, totalProjects, totalDepartments, allManagersCount, allEmployeesCount] =
      await Promise.all([
        Task.find(taskFilter).select(
          "taskTitle status priority assignedTo assignedEmp dueDate createdAt completedAt estimatedHours actualHours approvalStatus"
        ),
        req.user.role === "user" ? 0 : Project.countDocuments(projectFilter),
        req.user.role === "admin" ? Department.countDocuments() : 0,
        req.user.role === "admin" ? User.countDocuments({ role: "manager" }) : 0,
        req.user.role === "admin" ? User.countDocuments({ role: "user" }) : 0,
      ]);

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "done").length;
    const inProgressTasks = tasks.filter((t) => t.status === "in-progress").length;
    const todoTasks = tasks.filter((t) => t.status === "todo").length;
    const pendingApprovalTasks = tasks.filter(
      (t) => t.status === "review" || t.approvalStatus === "pending"
    ).length;
    const activeTasks = totalTasks - completedTasks;
    const overdueTasks = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "done"
    ).length;
    const todaysTasks = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) >= startOfToday && new Date(t.dueDate) <= endOfToday
    ).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Weekly progress (last 7 days)
    const weeklyProgress = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(startOfToday.getTime() - i * 86400000);
      const dayEnd = new Date(dayStart.getTime() + 86400000 - 1);
      const label = dayStart.toLocaleDateString("en-US", { weekday: "short" });

      const created = tasks.filter((t) => {
        const d = new Date(t.createdAt);
        return d >= dayStart && d <= dayEnd;
      }).length;
      const completed = tasks.filter((t) => {
        const d = t.completedAt ? new Date(t.completedAt) : null;
        return d && d >= dayStart && d <= dayEnd;
      }).length;

      weeklyProgress.push({ day: label, created, completed });
    }

    // Status breakdown
    const statusBreakdown = [
      { name: "To Do", value: todoTasks, color: "#94A3B8" },
      { name: "In Progress", value: inProgressTasks, color: "#6366F1" },
      { name: "In Review", value: pendingApprovalTasks, color: "#F59E0B" },
      { name: "Completed", value: completedTasks, color: "#10B981" },
    ];

    // Priority breakdown
    const priorityBreakdown = ["low", "medium", "high", "urgent"].map((p) => ({
      priority: p.charAt(0).toUpperCase() + p.slice(1),
      count: tasks.filter((t) => t.priority === p && t.status !== "done").length,
      completed: tasks.filter((t) => t.priority === p && t.status === "done").length,
    }));

    // Employee productivity table
    const employeesToShow =
      req.user.role === "admin"
        ? teamUsers.filter((u) => u.role === "user")
        : req.user.role === "manager"
          ? teamUsers
          : [];

    const employeePerformance = employeesToShow.map((emp) => {
      const empTasks = tasks.filter(
        (t) =>
          (t.assignedTo && t.assignedTo.toString() === emp._id.toString()) ||
          (!t.assignedTo && t.assignedEmp === emp.name)
      );
      const assigned = empTasks.length;
      const completed = empTasks.filter((t) => t.status === "done").length;
      const pending = assigned - completed;
      const overdue = empTasks.filter(
        (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "done"
      ).length;
      const performance = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;

      return {
        _id: emp._id,
        name: emp.name,
        email: emp.email,
        department: emp.department || "General",
        avatarColor: emp.avatarColor || "#4F46E5",
        assigned,
        completed,
        pending,
        overdue,
        performance,
      };
    });

    // Department performance (Admin only)
    const departmentStats = [];
    if (req.user.role === "admin") {
      const deptMap = {};
      for (const u of teamUsers) {
        const d = u.department || "General";
        if (!deptMap[d]) deptMap[d] = { department: d, members: 0, assigned: 0, completed: 0 };
        deptMap[d].members += 1;
      }
      for (const ep of employeePerformance) {
        const d = ep.department || "General";
        if (!deptMap[d]) deptMap[d] = { department: d, members: 0, assigned: 0, completed: 0 };
        deptMap[d].assigned += ep.assigned;
        deptMap[d].completed += ep.completed;
      }
      departmentStats.push(...Object.values(deptMap));
    }

    res.json({
      kpis: {
        totalEmployees: req.user.role === "admin" ? allEmployeesCount : teamUsers.length,
        totalManagers: allManagersCount,
        totalProjects,
        totalDepartments,
        totalTasks,
        activeTasks,
        completedTasks,
        inProgressTasks,
        todoTasks,
        pendingApprovalTasks,
        overdueTasks,
        todaysTasks,
        completionRate,
      },
      weeklyProgress,
      statusBreakdown,
      priorityBreakdown,
      employeePerformance,
      departmentStats,
    });
  } catch (err) {
    console.error("getStats error:", err);
    res.status(500).json({ error: "Failed to load dashboard stats" });
  }
};

// GET /api/dashboard/activity
const getActivity = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "manager") {
      const team = await User.find({ managerId: req.user.id }).select("_id");
      const actorIds = [req.user.id, ...team.map((m) => m._id)];
      filter = { actorId: { $in: actorIds } };
    } else if (req.user.role === "user") {
      filter = { actorId: req.user.id };
    }

    const logs = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json(logs);
  } catch (err) {
    console.error("getActivity error:", err);
    res.status(500).json({ error: "Failed to fetch activity logs" });
  }
};

// GET /api/dashboard/notifications
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json(notifications);
  } catch (err) {
    console.error("getNotifications error:", err);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
};

// PATCH /api/dashboard/notifications/:id/read
const markNotificationRead = async (req, res) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { isRead: true },
      { new: true }
    );
    if (!notif) return res.status(404).json({ error: "Notification not found" });
    res.json(notif);
  } catch (err) {
    res.status(500).json({ error: "Failed to mark notification read" });
  }
};

// PATCH /api/dashboard/notifications/read-all
const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true });
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    res.status(500).json({ error: "Failed to mark notifications read" });
  }
};

module.exports = {
  getStats,
  getActivity,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
