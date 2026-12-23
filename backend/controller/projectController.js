const Project = require("../model/Project");
const Task = require("../model/Task");
const { logActivity } = require("../utils/logger");

// GET /api/projects
const getProjects = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "manager") {
      filter = {
        $or: [{ managerId: req.user.id }, { createdBy: req.user.id }],
      };
    } else if (req.user.role === "user") {
      const userTaskProjectIds = await Task.distinct("projectId", {
        assignedTo: req.user.id,
        projectId: { $ne: null },
      });
      filter = { _id: { $in: userTaskProjectIds } };
    }

    const projects = await Project.find(filter)
      .populate("managerId", "name email avatarColor")
      .sort({ createdAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const tasks = await Task.find({ projectId: { $in: projectIds } }).select(
      "projectId status dueDate"
    );

    const now = new Date();
    const stats = {};
    for (const t of tasks) {
      const pid = t.projectId?.toString();
      if (!pid) continue;
      if (!stats[pid]) stats[pid] = { total: 0, completed: 0, inProgress: 0, overdue: 0 };
      stats[pid].total += 1;
      if (t.status === "done") stats[pid].completed += 1;
      if (t.status === "in-progress") stats[pid].inProgress += 1;
      if (t.dueDate && new Date(t.dueDate) < now && t.status !== "done") stats[pid].overdue += 1;
    }

    const enriched = projects.map((p) => {
      const s = stats[p._id.toString()] || { total: 0, completed: 0, inProgress: 0, overdue: 0 };
      const progress = s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0;
      return { ...p.toObject(), stats: { ...s, progress } };
    });

    res.json(enriched);
  } catch (err) {
    console.error("getProjects error:", err);
    res.status(500).json({ error: "Failed to fetch projects" });
  }
};

// POST /api/projects (Admin or Manager)
const createProject = async (req, res) => {
  try {
    const { name, description, department, managerId, status, dueDate, color } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: "Project name is required" });
    }

    const assignedManagerId =
      req.user.role === "manager" ? req.user.id : managerId || req.user.id;

    const project = await Project.create({
      name: name.trim(),
      description: description?.trim() || "",
      department: department?.trim() || req.user.department || "General",
      managerId: assignedManagerId,
      status: ["active", "completed", "on-hold"].includes(status) ? status : "active",
      dueDate: dueDate || null,
      color: color || "#4F46E5",
      createdBy: req.user.id,
    });

    await logActivity({
      user: req.user,
      action: "Created project",
      entityType: "project",
      entityId: project._id,
      details: project.name,
    });

    const populated = await Project.findById(project._id).populate(
      "managerId",
      "name email avatarColor"
    );
    res.status(201).json({ ...populated.toObject(), stats: { total: 0, completed: 0, inProgress: 0, overdue: 0, progress: 0 } });
  } catch (err) {
    console.error("createProject error:", err);
    res.status(500).json({ error: "Failed to create project" });
  }
};

// PUT /api/projects/:id
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: "Project not found" });

    if (
      req.user.role === "manager" &&
      project.managerId?.toString() !== req.user.id &&
      project.createdBy?.toString() !== req.user.id
    ) {
      return res.status(403).json({ error: "Forbidden: you can only update your own projects" });
    }

    const allowed = ["name", "description", "department", "status", "dueDate", "color"];
    if (req.user.role === "admin") allowed.push("managerId");

    for (const key of allowed) {
      if (req.body[key] !== undefined) project[key] = req.body[key];
    }
    await project.save();

    res.json(project);
  } catch (err) {
    console.error("updateProject error:", err);
    res.status(500).json({ error: "Failed to update project" });
  }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: "Project not found" });

    if (
      req.user.role === "manager" &&
      project.managerId?.toString() !== req.user.id &&
      project.createdBy?.toString() !== req.user.id
    ) {
      return res.status(403).json({ error: "Forbidden: you can only delete your own projects" });
    }

    await project.deleteOne();
    await Task.updateMany({ projectId: req.params.id }, { projectId: null });

    await logActivity({
      user: req.user,
      action: "Deleted project",
      entityType: "project",
      entityId: req.params.id,
      details: project.name,
    });

    res.json({ message: "Project deleted successfully" });
  } catch (err) {
    console.error("deleteProject error:", err);
    res.status(500).json({ error: "Failed to delete project" });
  }
};

module.exports = { getProjects, createProject, updateProject, deleteProject };
