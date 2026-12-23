const ActivityLog = require("../model/ActivityLog");
const Notification = require("../model/Notification");

const logActivity = async ({ user, action, entityType = "task", entityId = "", details = "" }) => {
  try {
    await ActivityLog.create({
      actorId: user?.id || user?._id || null,
      actorName: user?.name || "System",
      actorRole: user?.role || "system",
      action,
      entityType,
      entityId: String(entityId || ""),
      details,
    });
  } catch (err) {
    console.error("logActivity error:", err.message);
  }
};

const notifyUser = async ({ userId, title, message, type = "task", relatedTaskId = null }) => {
  if (!userId) return;
  try {
    await Notification.create({
      userId,
      title,
      message,
      type,
      relatedTaskId,
    });
  } catch (err) {
    console.error("notifyUser error:", err.message);
  }
};

const AVATAR_COLORS = [
  "#4F46E5",
  "#7C3AED",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
];

const pickAvatarColor = (seed = "") => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

module.exports = { logActivity, notifyUser, pickAvatarColor };
