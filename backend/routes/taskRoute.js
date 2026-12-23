const express = require("express");
const router = express.Router();
const { protect, managerOrAdmin } = require("../middleware/auth");
const {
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
} = require("../controller/taskController");

// AI routes
router.post("/suggest", protect, suggestTask);
router.post("/ai/breakdown", protect, breakdownTask);
router.post("/ai/prioritize", protect, prioritizeTask);
router.post("/ai/insights", protect, aiInsights);

// Task CRUD & workflows
router.post("/createTask", protect, managerOrAdmin, createTask);
router.get("/getTaskList", protect, getAllTask);
router.get("/:id", protect, getTaskById);
router.put("/:id", protect, updateTask);
router.post("/:id/approve", protect, managerOrAdmin, approveTask);
router.post("/:id/comments", protect, addComment);
router.post("/:id/subtasks", protect, managerOrAdmin, addSubtasks);
router.patch("/:id/subtasks/:subId", protect, toggleSubtask);
router.delete("/:id", protect, managerOrAdmin, deleteTask);

module.exports = router;
