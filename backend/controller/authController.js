const User = require("../model/User");
const Department = require("../model/Department");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { logActivity, pickAvatarColor } = require("../utils/logger");

const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      name: user.name,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const formatUser = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department || "General",
  departmentId: user.departmentId || null,
  managerId: user.managerId || null,
  skills: user.skills || "",
  jobTitle: user.jobTitle || "",
  isActive: user.isActive !== false,
  avatarColor: user.avatarColor || pickAvatarColor(user.name),
  createdAt: user.createdAt,
});

// Public Register: allow selecting role (admin, manager, or user/employee)
const register = async (req, res) => {
  try {
    const { name, email, password, department, skills, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const requestedRole = String(role || "user").toLowerCase().trim();
    const safeRole = ["admin", "manager", "user"].includes(requestedRole)
      ? requestedRole
      : "user";

    const deptName = department?.trim() || "General";
    let deptDoc = await Department.findOne({
      name: { $regex: `^${deptName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });
    if (!deptDoc && deptName) {
      deptDoc = await Department.create({
        name: deptName,
        description: `${deptName} department`,
      }).catch(() => null);
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashed,
      role: safeRole,
      department: deptDoc ? deptDoc.name : deptName,
      departmentId: deptDoc ? deptDoc._id : null,
      skills: skills?.trim() || "",
      avatarColor: pickAvatarColor(name.trim()),
    });

    await logActivity({
      user,
      action: `Registered new ${safeRole === "user" ? "employee" : safeRole} account`,
      entityType: "user",
      entityId: user._id,
      details: `${user.name} (${user.email}) joined as ${safeRole === "user" ? "Employee" : safeRole}`,
    });

    return res.status(201).json({
      token: signToken(user),
      user: formatUser(user),
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).populate(
      "managerId",
      "name email"
    );
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: "Your account has been deactivated. Contact your admin." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    return res.json({
      token: signToken(user),
      user: formatUser(user),
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// Get current user
const me = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("managerId", "name email department");
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(formatUser(user));
  } catch (err) {
    console.error("ME ERROR:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

// Update own profile (cannot elevate role or change managerId)
const updateProfile = async (req, res) => {
  try {
    const { name, skills, jobTitle, department } = req.body;
    const updates = {};
    if (name?.trim()) updates.name = name.trim();
    if (typeof skills === "string") updates.skills = skills.trim();
    if (typeof jobTitle === "string") updates.jobTitle = jobTitle.trim();
    if (typeof department === "string" && req.user.role === "admin") {
      updates.department = department.trim();
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true })
      .select("-password")
      .populate("managerId", "name email");

    if (!user) return res.status(404).json({ error: "User not found" });

    return res.json(formatUser(user));
  } catch (err) {
    console.error("UPDATE PROFILE ERROR:", err);
    return res.status(500).json({ error: "Failed to update profile" });
  }
};

// Change own password (requires current password)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: "Current password and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: "New password must be different from current password" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    await logActivity({
      user: req.user,
      action: "Changed account password",
      entityType: "user",
      entityId: user._id,
      details: `${user.name} updated their password`,
    });

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("CHANGE PASSWORD ERROR:", err);
    res.status(500).json({ error: "Failed to change password" });
  }
};

// Request password reset token (15-min expiry, stored hashed)
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) {
      return res.status(400).json({ error: "Email address is required" });
    }
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    // Always return success message for non-existent emails in production to prevent user enumeration
    if (!user) {
      return res.json({
        message: "If an account exists for that email, a reset link/token has been issued.",
      });
    }

    const rawToken = crypto.randomBytes(24).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const payload = {
      message: "Reset token generated (valid for 15 minutes).",
    };
    // Expose token only outside production (no SMTP server configured yet)
    if (process.env.NODE_ENV !== "production") {
      payload.resetToken = rawToken;
      payload.note = "Development mode: copy this token to reset your password (configure SMTP for email delivery in production).";
    }
    res.json(payload);
  } catch (err) {
    console.error("FORGOT PASSWORD ERROR:", err);
    res.status(500).json({ error: "Failed to initiate password reset" });
  }
};

// Complete password reset using token
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token?.trim() || !newPassword) {
      return res.status(400).json({ error: "Reset token and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const hashedToken = crypto.createHash("sha256").update(token.trim()).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return res.status(400).json({ error: "Invalid or expired reset token" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    await logActivity({
      user,
      action: "Reset account password",
      entityType: "user",
      entityId: user._id,
      details: `${user.name} completed password reset`,
    });

    res.json({ message: "Password has been reset successfully. You can now sign in." });
  } catch (err) {
    console.error("RESET PASSWORD ERROR:", err);
    res.status(500).json({ error: "Failed to reset password" });
  }
};

module.exports = {
  register,
  login,
  me,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  formatUser,
};
