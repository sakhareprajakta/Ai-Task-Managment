const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {
  getStats,
  getActivity,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require("../controller/dashboardController");

router.get("/stats", protect, getStats);
router.get("/activity", protect, getActivity);
router.get("/notifications", protect, getNotifications);
router.patch("/notifications/read-all", protect, markAllNotificationsRead);
router.patch("/notifications/:id/read", protect, markNotificationRead);

module.exports = router;
