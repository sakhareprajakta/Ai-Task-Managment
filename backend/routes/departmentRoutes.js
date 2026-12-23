const express = require("express");
const router = express.Router();
const { protect, adminOnly } = require("../middleware/auth");
const {
  getPublicDepartments,
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require("../controller/departmentController");

router.get("/public", getPublicDepartments);
router.get("/", protect, getDepartments);
router.post("/", protect, adminOnly, createDepartment);
router.put("/:id", protect, adminOnly, updateDepartment);
router.delete("/:id", protect, adminOnly, deleteDepartment);

module.exports = router;
