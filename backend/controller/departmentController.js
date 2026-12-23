const Department = require("../model/Department");
const User = require("../model/User");
const { logActivity } = require("../utils/logger");

// GET /api/departments/public — public list of department names for registration dropdown
const getPublicDepartments = async (req, res) => {
  try {
    const departments = await Department.find().select("_id name").sort({ name: 1 });
    res.json(departments);
  } catch (err) {
    console.error("getPublicDepartments error:", err);
    res.status(500).json({ error: "Failed to fetch departments" });
  }
};

// GET /api/departments
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find()
      .populate("managerId", "name email avatarColor")
      .sort({ name: 1 });

    const counts = await User.aggregate([
      { $group: { _id: "$department", count: { $sum: 1 } } },
    ]);
    const countMap = {};
    counts.forEach((c) => {
      if (c._id) countMap[c._id] = c.count;
    });

    const result = departments.map((d) => ({
      ...d.toObject(),
      memberCount: countMap[d.name] || 0,
    }));

    res.json(result);
  } catch (err) {
    console.error("getDepartments error:", err);
    res.status(500).json({ error: "Failed to fetch departments" });
  }
};

// POST /api/departments (Admin only)
const createDepartment = async (req, res) => {
  try {
    const { name, description, managerId } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: "Department name is required" });
    }

    const exists = await Department.findOne({ name: name.trim() });
    if (exists) {
      return res.status(409).json({ error: "Department already exists" });
    }

    const dept = await Department.create({
      name: name.trim(),
      description: description?.trim() || "",
      managerId: managerId || null,
      createdBy: req.user.id,
    });

    await logActivity({
      user: req.user,
      action: "Created department",
      entityType: "department",
      entityId: dept._id,
      details: dept.name,
    });

    const populated = await Department.findById(dept._id).populate(
      "managerId",
      "name email avatarColor"
    );
    res.status(201).json({ ...populated.toObject(), memberCount: 0 });
  } catch (err) {
    console.error("createDepartment error:", err);
    res.status(500).json({ error: "Failed to create department" });
  }
};

// PUT /api/departments/:id (Admin only)
const updateDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndUpdate(
      req.params.id,
      {
        ...(req.body.name ? { name: req.body.name.trim() } : {}),
        ...(req.body.description !== undefined ? { description: req.body.description } : {}),
        ...(req.body.managerId !== undefined ? { managerId: req.body.managerId || null } : {}),
      },
      { new: true }
    ).populate("managerId", "name email avatarColor");

    if (!dept) return res.status(404).json({ error: "Department not found" });
    res.json(dept);
  } catch (err) {
    console.error("updateDepartment error:", err);
    res.status(500).json({ error: "Failed to update department" });
  }
};

// DELETE /api/departments/:id (Admin only)
const deleteDepartment = async (req, res) => {
  try {
    const dept = await Department.findByIdAndDelete(req.params.id);
    if (!dept) return res.status(404).json({ error: "Department not found" });

    await logActivity({
      user: req.user,
      action: "Deleted department",
      entityType: "department",
      entityId: req.params.id,
      details: dept.name,
    });

    res.json({ message: "Department deleted successfully" });
  } catch (err) {
    console.error("deleteDepartment error:", err);
    res.status(500).json({ error: "Failed to delete department" });
  }
};

module.exports = {
  getPublicDepartments,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
