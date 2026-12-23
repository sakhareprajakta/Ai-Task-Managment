const express = require("express");
const router = express.Router();
const { protect, adminOnly, managerOrAdmin } = require("../middleware/auth");
const {
  getUsers,
  getManagers,
  createUser,
  updateUser,
  deleteUser,
  adminResetPassword,
} = require("../controller/userController");

router.get("/", protect, managerOrAdmin, getUsers);
router.get("/managers", protect, managerOrAdmin, getManagers);
router.post("/", protect, adminOnly, createUser);
router.put("/:id", protect, adminOnly, updateUser);
router.put("/:id/reset-password", protect, adminOnly, adminResetPassword);
router.delete("/:id", protect, adminOnly, deleteUser);

module.exports = router;
