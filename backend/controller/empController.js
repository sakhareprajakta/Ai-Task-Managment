const Emp = require("../model/Emp");
const { logActivity } = require("../utils/logger");

// Create Emp (Admin only)
exports.createEmp = async (req, res) => {
  try {
    const { empId, empName, empSkills, userId, email, department, managerId, role } = req.body;
    if (!empId || !empName) {
      return res.status(400).json({ error: "Employee ID and Name are required" });
    }

    const emp = new Emp({
      empId: empId.toUpperCase().trim(),
      empName: empName.trim(),
      empSkills: empSkills || "",
      email: email || "",
      department: department || "General",
      managerId: managerId || null,
      role: role === "manager" ? "manager" : "employee",
      userId: userId || null,
    });
    await emp.save();

    await logActivity({
      user: req.user,
      action: "Added employee record",
      entityType: "employee",
      entityId: emp._id,
      details: `${emp.empName} (${emp.empId})`,
    });

    res.status(201).json(emp);
  } catch (error) {
    console.error("createEmp error", error);
    if (error.code === 11000) {
      return res.status(409).json({ error: "Employee ID already exists" });
    }
    res.status(500).json({ error: "Failed to create employee" });
  }
};

// Get Emp (scoped by role)
exports.getAllEmp = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "admin") {
      filter = {};
    } else if (req.user.role === "manager") {
      filter = { managerId: req.user.id };
    } else {
      filter = { userId: req.user.id };
    }
    const emps = await Emp.find(filter)
      .populate("managerId", "name email")
      .sort({ createdAt: -1 });
    res.json(emps);
  } catch (error) {
    console.error("getAllEmp error", error.message);
    res.status(500).json({ error: "Failed to fetch employees" });
  }
};

// Update Emp (Admin only) - fixed bug where `update`/`updated` and `stattus` were typo'd
exports.updateEmp = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await Emp.findByIdAndUpdate(id, req.body, { new: true });
    if (!updated) return res.status(404).json({ error: "Employee not found" });
    res.json(updated);
  } catch (error) {
    console.error("updateEmp error:", error.message);
    res.status(500).json({ error: "Failed to update employee" });
  }
};

// Delete Emp (Admin only)
exports.deleteEmp = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Emp.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: "Employee not found" });

    await logActivity({
      user: req.user,
      action: "Deleted employee record",
      entityType: "employee",
      entityId: id,
      details: `${deleted.empName} (${deleted.empId})`,
    });

    res.json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("deleteEmp error", error.message);
    res.status(500).json({ error: "Failed to delete employee" });
  }
};
