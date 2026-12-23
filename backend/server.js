require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const PORT = process.env.PORT || 5000;

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(cors());

const empRoutes = require("./routes/empRoutes");
const taskRoute = require("./routes/taskRoute");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const projectRoutes = require("./routes/projectRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/emp", empRoutes);
app.use("/api/task", taskRoute);
app.use("/api/projects", projectRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/", (req, res) =>
  res.json({
    status: "ok",
    message: "TaskFlow AI Task Management API running",
    version: "2.0.0",
  })
);

// Centralized error handler
app.use((err, req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

app.listen(PORT, () => console.log(`Server is running on PORT ${PORT}`));
