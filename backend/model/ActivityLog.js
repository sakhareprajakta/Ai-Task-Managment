const mongoose = require("mongoose");

const ActivityLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    actorName: { type: String, default: "System" },
    actorRole: { type: String, default: "system" },
    action: { type: String, required: true },
    entityType: {
      type: String,
      enum: ["task", "user", "employee", "project", "department", "ai"],
      default: "task",
      index: true,
    },
    entityId: { type: String, default: "" },
    details: { type: String, default: "" },
  },
  { timestamps: true }
);

ActivityLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ActivityLog", ActivityLogSchema);
