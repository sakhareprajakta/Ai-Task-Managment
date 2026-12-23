const express = require("express");
const router = express.Router();
const { protect, managerOrAdmin } = require("../middleware/auth");
const {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} = require("../controller/projectController");

router.get("/", protect, getProjects);
router.post("/", protect, managerOrAdmin, createProject);
router.put("/:id", protect, managerOrAdmin, updateProject);
router.delete("/:id", protect, managerOrAdmin, deleteProject);

module.exports = router;
