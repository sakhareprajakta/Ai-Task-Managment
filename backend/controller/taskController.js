const mongoose = require("mongoose");
const Task = require("../model/Task");
const User = require("../model/User");
const {
  getTaskSuggestion,
  getTaskPrediction,
  getTaskBreakdown,
  getSmartPriority,
  getAIInsights,
} = require("../services/aiServices");
const { logActivity, notifyUser } = require("../utils/logger");

// Helper: get team user IDs for a manager
const getManagerTeamIds = async (managerId) => {
  const members = await User.find({ managerId }).select("_id name");
  return {
    ids: members.map((m) => m._id.toString()),
    objectIds: members.map((m) => m._id),
    names: members.map((m) => m.name),
  };
};

// Helper: strict backend resource-level authorization
const canAccessTask = async (user, task) => {
  if (user.role === "admin") return true;
  if (user.role === "manager") {
    if (task.managerId?.toString() === user.id) return true;
    if (task.assignedBy?.toString() === user.id) return true;
    if (task.assignedTo) {
      const team = await getManagerTeamIds(user.id);
      if (team.ids.includes(task.assignedTo.toString())) return true;
    }
    return false;
  }
  // Employee: only own tasks!
  if (task.assignedTo && task.assignedTo.toString() === user.id) return true;
  // Backward compatibility for legacy tasks that only stored assignedEmp string
  if (!task.assignedTo && task.assignedEmp && task.assignedEmp === user.name) return true;
  return false;
};

// Helper: build query scope by role
const buildTaskScope = async (user) => {
  if (user.role === "admin") return {};
  if (user.role === "manager") {
    const team = await getManagerTeamIds(user.id);
    return {
      $or: [
        { managerId: user.id },
        { assignedBy: user.id },
        { assignedTo: { $in: team.objectIds } },
      ],
    };
  }
  return {
    $or: [
      { assignedTo: user.id },
      { assignedTo: null, assignedEmp: user.name },
    ],
  };
};

// ── AI Endpoints ────────────────────────────────────────────────────────────
const suggestTask = async (req, res) => {
  try {
    const { input } = req.body;
    if (!input) return res.status(400).json({ error: "Input is required" });
    const suggestion = await getTaskSuggestion(input);
    res.status(200).json({ suggestion });
  } catch (error) {
    console.error("suggestTask error:", error?.message || error);
    res.status(500).json({ error: "Failed to get suggestion" });
  }
};

const breakdownTask = async (req, res) => {
  try {
    const { title, description = "" } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: "Task title is required" });
    const result = await getTaskBreakdown(title.trim(), description);
    await logActivity({
      user: req.user,
      action: "Generated AI task breakdown",
      entityType: "ai",
      details: title.trim(),
    });
    res.json(result);
  } catch (error) {
    console.error("breakdownTask error:", error);
    res.status(500).json({ error: "Failed to generate breakdown" });
  }
};

const prioritizeTask = async (req, res) => {
  try {
    const { title, description = "", dueDate = null } = req.body;
    if (!title?.trim()) return res.status(400).json({ error: "Task title is required" });
    const result = await getSmartPriority(title.trim(), description, dueDate);
    res.json(result);
  } catch (error) {
    console.error("prioritizeTask error:", error);
    res.status(500).json({ error: "Failed to estimate priority" });
  }
};

const aiInsights = async (req, res) => {
  try {
    const { mode = "summary" } = req.body;
    const scope = await buildTaskScope(req.user);
    const tasks = await Task.find(scope).sort({ dueDate: 1, createdAt: -1 }).limit(50);
    const result = await getAIInsights({
      mode,
      tasks,
      role: req.user.role === "user" ? "employee" : req.user.role,
      userName: req.user.name,
    });
    res.json(result);
  } catch (error) {
    console.error("aiInsights error:", error);
    res.status(500).json({ error: "Failed to generate AI insights" });
  }
};

// ── CRUD Endpoints ──────────────────────────────────────────────────────────
const createTask = async (req, res) => {
  try {
    const {
      taskTitle,
      taskDesc = "",
      assignedEmp = "",
      assignedTo = null,
      status = "todo",
      priority = "medium",
      dueDate = null,
      projectId = null,
      estimatedHours = null,
      subtasks = [],
    } = req.body;

    if (!taskTitle?.trim()) {
      return res.status(400).json({ error: "Task title is required" });
    }

    let resolvedAssignedTo = assignedTo || null;
    let resolvedAssignedEmp = assignedEmp || "";
    let resolvedManagerId = req.user.role === "manager" ? req.user.id : null;

    if (resolvedAssignedTo && mongoose.Types.ObjectId.isValid(resolvedAssignedTo)) {
      const assignee = await User.findById(resolvedAssignedTo).select("name managerId role");
      if (!assignee) {
        return res.status(404).json({ error: "Assigned user not found" });
      }
      // Manager permission enforcement: can only assign to own team!
      if (
        req.user.role === "manager" &&
        assignee.managerId?.toString() !== req.user.id &&
        assignee._id.toString() !== req.user.id
      ) {
        return res.status(403).json({
          error: "Forbidden: managers can only assign tasks to their own team members",
        });
      }
      resolvedAssignedEmp = resolvedAssignedEmp || assignee.name;
      resolvedManagerId = resolvedManagerId || assignee.managerId || null;
    }

    // AI time estimation (non-blocking fallback)
    let estimatedTime = estimatedHours ? `${estimatedHours} hours` : "";
    if (!estimatedTime) {
      try {
        estimatedTime = await getTaskPrediction(taskTitle.trim());
      } catch {
        estimatedTime = "2-4 hours";
      }
    }

    const safeStatus = ["todo", "in-progress", "review", "done"].includes(status)
      ? status
      : "todo";
    const safePriority = ["low", "medium", "high", "urgent"].includes(priority)
      ? priority
      : "medium";

    const cleanSubtasks = Array.isArray(subtasks)
      ? subtasks
          .filter((s) => (typeof s === "string" ? s.trim() : s?.title?.trim()))
          .map((s) => ({
            title: typeof s === "string" ? s.trim() : s.title.trim(),
            completed: Boolean(s.completed),
            estimatedHours: Number(s.estimatedHours) || 1,
            assignedEmp: s.assignedEmp || "",
            assignedTo: s.assignedTo || null,
          }))
      : [];

    const task = await Task.create({
      taskTitle: taskTitle.trim(),
      taskDesc,
      assignedEmp: resolvedAssignedEmp,
      assignedTo: resolvedAssignedTo,
      assignedBy: req.user.id,
      managerId: resolvedManagerId,
      projectId: projectId || null,
      status: safeStatus,
      priority: safePriority,
      dueDate: dueDate || null,
      estimatedTime,
      estimatedHours: estimatedHours ? Number(estimatedHours) : null,
      subtasks: cleanSubtasks,
      completedAt: safeStatus === "done" ? new Date() : null,
      approvalStatus: safeStatus === "done" ? "approved" : "none",
    });

    if (resolvedAssignedTo && resolvedAssignedTo.toString() !== req.user.id) {
      await notifyUser({
        userId: resolvedAssignedTo,
        title: "New Task Assigned",
        message: `${req.user.name} assigned "${task.taskTitle}" to you.`,
        type: "task",
        relatedTaskId: task._id,
      });
    }

    await logActivity({
      user: req.user,
      action: "Created task",
      entityType: "task",
      entityId: task._id,
      details: `${task.taskTitle}${resolvedAssignedEmp ? ` → ${resolvedAssignedEmp}` : ""}`,
    });

    const populated = await Task.findById(task._id)
      .populate("projectId", "name color")
      .populate("assignedBy", "name role")
      .populate("assignedTo", "name email avatarColor");

    res.status(201).json(populated);
  } catch (error) {
    console.error("createTask error:", error);
    res.status(500).json({ error: "Failed to create task" });
  }
};

const getAllTask = async (req, res) => {
  try {
    const scope = await buildTaskScope(req.user);
    const { status, priority, projectId, search } = req.query;

    const filter = { ...scope };
    if (status && status !== "all") filter.status = status;
    if (priority && priority !== "all") filter.priority = priority;
    if (projectId && projectId !== "all") filter.projectId = projectId;
    if (search?.trim()) {
      filter.$and = [
        {
          $or: [
            { taskTitle: { $regex: search.trim(), $options: "i" } },
            { taskDesc: { $regex: search.trim(), $options: "i" } },
            { assignedEmp: { $regex: search.trim(), $options: "i" } },
          ],
        },
      ];
    }

    const tasks = await Task.find(filter)
      .populate("projectId", "name color")
      .populate("assignedBy", "name role")
      .populate("assignedTo", "name email avatarColor department")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    console.error("getAllTask error:", error);
    res.status(500).json({ error: "Failed to fetch tasks" });
  }
};

// GET /api/task/:id — enforces strict ownership check!
const getTaskById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid task ID" });
    }
    const task = await Task.findById(req.params.id)
      .populate("projectId", "name color")
      .populate("assignedBy", "name role")
      .populate("assignedTo", "name email avatarColor department");

    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) {
      return res.status(403).json({ error: "Forbidden: you do not have access to this task" });
    }

    res.json(task);
  } catch (error) {
    console.error("getTaskById error:", error);
    res.status(500).json({ error: "Failed to fetch task" });
  }
};

// PUT /api/task/:id — enforces role & field-level permissions
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid task ID" });
    }

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) {
      return res.status(403).json({ error: "Forbidden: you do not have permission to update this task" });
    }

    const prevStatus = task.status;

    if (req.user.role === "user") {
      // Employee can ONLY update status (todo/in-progress/review) and actualHours on own task
      if (req.body.status !== undefined) {
        const empStatuses = ["todo", "in-progress", "review"];
        if (!empStatuses.includes(req.body.status)) {
          return res.status(403).json({
            error: "Employees must submit tasks for manager review instead of marking directly as done",
          });
        }
        task.status = req.body.status;
        if (req.body.status === "review") {
          task.approvalStatus = "pending";
          const targetNotify = task.managerId || task.assignedBy;
          if (targetNotify) {
            await notifyUser({
              userId: targetNotify,
              title: "Task Ready for Approval",
              message: `${req.user.name} submitted "${task.taskTitle}" for review.`,
              type: "approval",
              relatedTaskId: task._id,
            });
          }
        }
      }
      if (req.body.actualHours !== undefined) {
        task.actualHours = Math.max(0, Number(req.body.actualHours) || 0);
      }
    } else {
      // Manager or Admin
      const fields = [
        "taskTitle",
        "taskDesc",
        "priority",
        "status",
        "dueDate",
        "estimatedHours",
        "estimatedTime",
        "actualHours",
        "projectId",
        "assignedEmp",
        "assignedTo",
      ];
      for (const f of fields) {
        if (req.body[f] !== undefined) {
          task[f] = req.body[f] === "" && ["projectId", "assignedTo", "dueDate"].includes(f)
            ? null
            : req.body[f];
        }
      }
      if (req.body.assignedTo && mongoose.Types.ObjectId.isValid(req.body.assignedTo)) {
        const assignee = await User.findById(req.body.assignedTo).select("name managerId");
        if (assignee) {
          if (
            req.user.role === "manager" &&
            assignee.managerId?.toString() !== req.user.id &&
            assignee._id.toString() !== req.user.id
          ) {
            return res.status(403).json({
              error: "Managers can only assign tasks to members of their own team",
            });
          }
          task.assignedEmp = assignee.name;
          task.managerId = req.user.role === "manager" ? req.user.id : assignee.managerId || task.managerId;
        }
      }
      if (task.status === "done" && prevStatus !== "done") {
        task.completedAt = new Date();
        task.approvalStatus = "approved";
        task.approvedBy = req.user.id;
        task.approvedAt = new Date();
      } else if (task.status !== "done" && prevStatus === "done") {
        task.completedAt = null;
      }
    }

    await task.save();

    if (task.status !== prevStatus) {
      await logActivity({
        user: req.user,
        action: `Changed task status to ${task.status}`,
        entityType: "task",
        entityId: task._id,
        details: task.taskTitle,
      });
    }

    const populated = await Task.findById(task._id)
      .populate("projectId", "name color")
      .populate("assignedBy", "name role")
      .populate("assignedTo", "name email avatarColor department");

    res.status(200).json(populated);
  } catch (error) {
    console.error("updateTask error:", error);
    res.status(500).json({ error: "Failed to update task" });
  }
};

// POST /api/task/:id/approve — Manager/Admin approval workflow
const approveTask = async (req, res) => {
  try {
    const { decision, note = "" } = req.body;
    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ error: "Decision must be 'approved' or 'rejected'" });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) {
      return res.status(403).json({ error: "Forbidden: cannot approve tasks outside your team" });
    }

    task.approvalStatus = decision;
    task.approvalNote = note.trim();
    task.approvedBy = req.user.id;
    task.approvedAt = new Date();
    if (decision === "approved") {
      task.status = "done";
      task.completedAt = new Date();
    } else {
      task.status = "in-progress";
      task.completedAt = null;
    }

    await task.save();

    if (task.assignedTo) {
      await notifyUser({
        userId: task.assignedTo,
        title: decision === "approved" ? "Task Approved" : "Task Changes Requested",
        message: `"${task.taskTitle}" was ${decision} by ${req.user.name}.${note ? ` Note: ${note}` : ""}`,
        type: "approval",
        relatedTaskId: task._id,
      });
    }

    await logActivity({
      user: req.user,
      action: `${decision === "approved" ? "Approved" : "Requested changes on"} task`,
      entityType: "task",
      entityId: task._id,
      details: `${task.taskTitle}${note ? ` — ${note}` : ""}`,
    });

    const populated = await Task.findById(task._id)
      .populate("projectId", "name color")
      .populate("assignedBy", "name role")
      .populate("assignedTo", "name email avatarColor department");

    res.json(populated);
  } catch (error) {
    console.error("approveTask error:", error);
    res.status(500).json({ error: "Failed to process task approval" });
  }
};

// POST /api/task/:id/comments
const addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: "Comment text is required" });

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });

    task.comments.push({
      userId: req.user.id,
      userName: req.user.name,
      userRole: req.user.role,
      text: text.trim(),
      createdAt: new Date(),
    });
    await task.save();

    const notifyTarget =
      req.user.role === "user" ? task.managerId || task.assignedBy : task.assignedTo;
    if (notifyTarget && notifyTarget.toString() !== req.user.id) {
      await notifyUser({
        userId: notifyTarget,
        title: "New Comment on Task",
        message: `${req.user.name} commented on "${task.taskTitle}".`,
        type: "task",
        relatedTaskId: task._id,
      });
    }

    res.status(201).json(task.comments);
  } catch (error) {
    console.error("addComment error:", error);
    res.status(500).json({ error: "Failed to add comment" });
  }
};

// POST /api/task/:id/subtasks
const addSubtasks = async (req, res) => {
  try {
    const { subtasks } = req.body;
    if (!Array.isArray(subtasks) || subtasks.length === 0) {
      return res.status(400).json({ error: "Subtasks array is required" });
    }
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });

    for (const s of subtasks) {
      const title = typeof s === "string" ? s.trim() : s?.title?.trim();
      if (title) {
        task.subtasks.push({
          title,
          completed: false,
          estimatedHours: Number(s?.estimatedHours) || 1,
          assignedEmp: s?.assignedEmp || "",
          assignedTo: s?.assignedTo || null,
        });
      }
    }
    await task.save();
    res.status(201).json(task.subtasks);
  } catch (error) {
    console.error("addSubtasks error:", error);
    res.status(500).json({ error: "Failed to add subtasks" });
  }
};

// PATCH /api/task/:id/subtasks/:subId
const toggleSubtask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });

    const sub = task.subtasks.id(req.params.subId);
    if (!sub) return res.status(404).json({ error: "Subtask not found" });

    sub.completed = req.body.completed !== undefined ? Boolean(req.body.completed) : !sub.completed;
    await task.save();
    res.json(task.subtasks);
  } catch (error) {
    console.error("toggleSubtask error:", error);
    res.status(500).json({ error: "Failed to update subtask" });
  }
};

// DELETE /api/task/:id (Manager/Admin scoped)
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ error: "Task not found" });

    const allowed = await canAccessTask(req.user, task);
    if (!allowed) {
      return res.status(403).json({ error: "Forbidden: cannot delete tasks outside your team" });
    }

    await task.deleteOne();

    await logActivity({
      user: req.user,
      action: "Deleted task",
      entityType: "task",
      entityId: id,
      details: task.taskTitle,
    });

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("deleteTask error:", error);
    res.status(500).json({ error: "Failed to delete task" });
  }
};

module.exports = {
  suggestTask,
  breakdownTask,
  prioritizeTask,
  aiInsights,
  createTask,
  getAllTask,
  getTaskById,
  updateTask,
  approveTask,
  addComment,
  addSubtasks,
  toggleSubtask,
  deleteTask,
};
