const bcrypt = require("bcryptjs");
const User = require("../model/User");
const Emp = require("../model/Emp");
const Task = require("../model/Task");
const { formatUser } = require("./authController");
const { logActivity, notifyUser, pickAvatarColor } = require("../utils/logger");

// GET /api/users - Admin gets all users; Manager gets own team only; Employee denied
const getUsers = async (req, res) => {
  try {
    const { role, department } = req.query;
    let filter = {};

    if (req.user.role === "admin") {
      if (role) filter.role = role;
      if (department) filter.department = department;
    } else if (req.user.role === "manager") {
      filter.managerId = req.user.id;
      filter.role = "user";
    } else {
      return res.status(403).json({ error: "Access denied" });
    }

    const users = await User.find(filter)
      .select("-password")
      .populate("managerId", "name email")
      .sort({ createdAt: -1 });

    // Attach live task performance metrics for each user
    const userIds = users.map((u) => u._id);
    const tasks = await Task.find({ assignedTo: { $in: userIds } }).select(
      "assignedTo status dueDate"
    );
    const now = new Date();

    const statsByUser = {};
    for (const t of tasks) {
      const uid = t.assignedTo?.toString();
      if (!uid) continue;
      if (!statsByUser[uid]) {
        statsByUser[uid] = { assigned: 0, completed: 0, pending: 0, overdue: 0 };
      }
      statsByUser[uid].assigned += 1;
      if (t.status === "done") statsByUser[uid].completed += 1;
      else statsByUser[uid].pending += 1;
      if (t.dueDate && new Date(t.dueDate) < now && t.status !== "done") {
        statsByUser[uid].overdue += 1;
      }
    }

    const enriched = users.map((u) => {
      const s = statsByUser[u._id.toString()] || {
        assigned: 0,
        completed: 0,
        pending: 0,
        overdue: 0,
      };
      const performance = s.assigned > 0 ? Math.round((s.completed / s.assigned) * 100) : 0;
      return {
        ...formatUser(u),
        stats: { ...s, performance },
      };
    });

    res.json(enriched);
  } catch (err) {
    console.error("getUsers error:", err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

// GET /api/users/managers - list active managers (Admin & Manager)
const getManagers = async (req, res) => {
  try {
    const managers = await User.find({ role: "manager", isActive: { $ne: false } })
      .select("name email department departmentId avatarColor")
      .sort({ name: 1 });
    res.json(managers);
  } catch (err) {
    console.error("getManagers error:", err);
    res.status(500).json({ error: "Failed to fetch managers" });
  }
};

// POST /api/users - Admin ONLY: create Manager or Employee
const createUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = "user",
      department = "General",
      departmentId = null,
      managerId = null,
      skills = "",
      jobTitle = "",
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const validRoles = ["manager", "user", "admin"];
    const safeRole = validRoles.includes(role) ? role : "user";
    const normalizedEmail = email.toLowerCase().trim();

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ error: "A user with this email already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashed,
      role: safeRole,
      department: department.trim() || "General",
      departmentId: departmentId || null,
      managerId: safeRole === "user" && managerId ? managerId : null,
      skills: skills.trim(),
      jobTitle: jobTitle.trim(),
      avatarColor: pickAvatarColor(name.trim()),
    });

    // Keep Emp collection in sync for backward compatibility
    if (safeRole !== "admin") {
      const empCount = await Emp.countDocuments();
      const empId = `${safeRole === "manager" ? "MGR" : "EMP"}${String(empCount + 1).padStart(3, "0")}-${Math.floor(10 + Math.random() * 89)}`;
      await Emp.create({
        empId,
        empName: user.name,
        empSkills: user.skills,
        email: user.email,
        department: user.department,
        departmentId: user.departmentId,
        managerId: user.managerId,
        role: safeRole === "manager" ? "manager" : "employee",
        userId: user._id,
      }).catch(() => {});
    }

    await notifyUser({
      userId: user._id,
      title: "Welcome to TaskFlow",
      message: `Your ${safeRole === "user" ? "Employee" : safeRole} account has been created by ${req.user.name}.`,
      type: "team",
    });

    if (user.managerId) {
      await notifyUser({
        userId: user.managerId,
        title: "New Team Member Assigned",
        message: `${user.name} has been added to your team.`,
        type: "team",
      });
    }

    await logActivity({
      user: req.user,
      action: `Created ${safeRole === "user" ? "employee" : safeRole} account`,
      entityType: "user",
      entityId: user._id,
      details: `${user.name} (${user.email}) — ${user.department}`,
    });

    const populated = await User.findById(user._id)
      .select("-password")
      .populate("managerId", "name email");

    res.status(201).json(formatUser(populated));
  } catch (err) {
    console.error("createUser error:", err);
    res.status(500).json({ error: "Failed to create user" });
  }
};

// PUT /api/users/:id - Admin ONLY: update role, department, managerId, isActive
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, department, departmentId, managerId, skills, jobTitle, isActive } = req.body;

    const existing = await User.findById(id);
    if (!existing) return res.status(404).json({ error: "User not found" });

    const updates = {};
    if (name?.trim()) updates.name = name.trim();
    if (role && ["admin", "manager", "user"].includes(role)) updates.role = role;
    if (typeof department === "string") updates.department = department.trim();
    if (departmentId !== undefined) updates.departmentId = departmentId || null;
    if (managerId !== undefined) updates.managerId = managerId || null;
    if (typeof skills === "string") updates.skills = skills.trim();
    if (typeof jobTitle === "string") updates.jobTitle = jobTitle.trim();
    if (typeof isActive === "boolean") updates.isActive = isActive;

    const prevManagerId = existing.managerId?.toString();
    const updated = await User.findByIdAndUpdate(id, updates, { new: true })
      .select("-password")
      .populate("managerId", "name email");

    // Sync Emp record if exists
    await Emp.findOneAndUpdate(
      { userId: updated._id },
      {
        empName: updated.name,
        empSkills: updated.skills,
        department: updated.department,
        managerId: updated.managerId,
        isActive: updated.isActive,
      }
    ).catch(() => {});

    // Notify new manager if reassigned
    if (managerId && managerId !== prevManagerId) {
      await notifyUser({
        userId: managerId,
        title: "Team Assignment Updated",
        message: `${updated.name} has been assigned to your team.`,
        type: "team",
      });
      // Update open tasks' managerId to keep manager dashboards accurate
      await Task.updateMany(
        { assignedTo: updated._id, status: { $ne: "done" } },
        { managerId }
      );
    }

    await logActivity({
      user: req.user,
      action: "Updated user details",
      entityType: "user",
      entityId: updated._id,
      details: `${updated.name} (${updated.role === "user" ? "employee" : updated.role})`,
    });

    res.json(formatUser(updated));
  } catch (err) {
    console.error("updateUser error:", err);
    res.status(500).json({ error: "Failed to update user" });
  }
};

// DELETE /api/users/:id - Admin ONLY
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ error: "You cannot delete your own account" });
    }
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: "User not found" });

    await Emp.deleteMany({ userId: id });
    // Clear manager reference if deleted user was a manager
    await User.updateMany({ managerId: id }, { managerId: null });

    await logActivity({
      user: req.user,
      action: "Deleted user account",
      entityType: "user",
      entityId: id,
      details: `${deleted.name} (${deleted.email})`,
    });

    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("deleteUser error:", err);
    res.status(500).json({ error: "Failed to delete user" });
  }
};

// PUT /api/users/:id/reset-password - Admin ONLY: reset a user's password
const adminResetPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    await notifyUser({
      userId: user._id,
      title: "Password Reset by Admin",
      message: `Your password was reset by ${req.user.name}. Please sign in with your new temporary password and update it in Profile & Settings.`,
      type: "system",
    });

    await logActivity({
      user: req.user,
      action: "Reset user password",
      entityType: "user",
      entityId: user._id,
      details: `Reset password for ${user.name} (${user.email})`,
    });

    res.json({ message: `Password reset for ${user.name}` });
  } catch (err) {
    console.error("adminResetPassword error:", err);
    res.status(500).json({ error: "Failed to reset user password" });
  }
};

module.exports = { getUsers, getManagers, createUser, updateUser, deleteUser, adminResetPassword };
