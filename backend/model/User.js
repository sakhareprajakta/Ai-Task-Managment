const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "manager", "user"],
      default: "user",
      index: true,
    },
    department: { type: String, default: "General", trim: true },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
      index: true,
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    skills: { type: String, default: "", trim: true },
    jobTitle: { type: String, default: "", trim: true },
    isActive: { type: Boolean, default: true },
    avatarColor: { type: String, default: "#4F46E5" },
    resetPasswordToken: { type: String, default: null, select: false },
    resetPasswordExpires: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, managerId: 1 });

module.exports = mongoose.model("User", UserSchema);
