require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./model/User");
const Emp = require("./model/Emp");
const Department = require("./model/Department");
const Project = require("./model/Project");
const Task = require("./model/Task");
const Notification = require("./model/Notification");
const ActivityLog = require("./model/ActivityLog");

const daysFromNow = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
};

const upsertUser = async ({ name, email, password, role, department, managerId, skills, jobTitle, avatarColor }) => {
  const normalizedEmail = email.toLowerCase().trim();
  let user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    const hashed = await bcrypt.hash(password, 10);
    user = await User.create({
      name,
      email: normalizedEmail,
      password: hashed,
      role,
      department,
      managerId: managerId || null,
      skills: skills || "",
      jobTitle: jobTitle || "",
      avatarColor,
      isActive: true,
    });
    console.log(`  + Created ${role}: ${email}`);
  } else {
    console.log(`  = Exists ${role}: ${email}`);
  }
  return user;
};

const seed = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in backend/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  const defaultPass = "Pass@123";

  // 1. Users: 1 Admin, 2 Managers, 4 Employees
  const admin = await upsertUser({
    name: "Aarav Mehta",
    email: "admin@taskflow.local",
    password: defaultPass,
    role: "admin",
    department: "Executive",
    skills: "Leadership, Strategy, Operations",
    jobTitle: "Organization Admin",
    avatarColor: "#7C3AED",
  });

  const mgrEng = await upsertUser({
    name: "Neha Kulkarni",
    email: "manager@taskflow.local",
    password: defaultPass,
    role: "manager",
    department: "Engineering",
    skills: "Node.js, System Design, Agile",
    jobTitle: "Engineering Manager",
    avatarColor: "#4F46E5",
  });

  const mgrDesign = await upsertUser({
    name: "Rohan Desai",
    email: "design.manager@taskflow.local",
    password: defaultPass,
    role: "manager",
    department: "Design",
    skills: "Figma, Design Systems, UX Research",
    jobTitle: "Design Lead",
    avatarColor: "#0EA5E9",
  });

  const rahul = await upsertUser({
    name: "Rahul Verma",
    email: "rahul@taskflow.local",
    password: defaultPass,
    role: "user",
    department: "Engineering",
    managerId: mgrEng._id,
    skills: "React, Tailwind CSS, JavaScript",
    jobTitle: "Frontend Developer",
    avatarColor: "#10B981",
  });

  const priya = await upsertUser({
    name: "Priya Sharma",
    email: "priya@taskflow.local",
    password: defaultPass,
    role: "user",
    department: "Engineering",
    managerId: mgrEng._id,
    skills: "Node.js, Express, MongoDB, JWT",
    jobTitle: "Backend Developer",
    avatarColor: "#EC4899",
  });

  const amit = await upsertUser({
    name: "Amit Patel",
    email: "amit@taskflow.local",
    password: defaultPass,
    role: "user",
    department: "Engineering",
    managerId: mgrEng._id,
    skills: "QA, Jest, Playwright, API Testing",
    jobTitle: "QA Engineer",
    avatarColor: "#F59E0B",
  });

  const sneha = await upsertUser({
    name: "Sneha Joshi",
    email: "sneha@taskflow.local",
    password: defaultPass,
    role: "user",
    department: "Design",
    managerId: mgrDesign._id,
    skills: "Figma, Prototyping, UI Design",
    jobTitle: "Product Designer",
    avatarColor: "#14B8A6",
  });

  // 2. Keep Emp collection in sync (idempotent)
  const empSeeds = [
    { empId: "MGR001", user: mgrEng, role: "manager" },
    { empId: "MGR002", user: mgrDesign, role: "manager" },
    { empId: "EMP001", user: rahul, role: "employee" },
    { empId: "EMP002", user: priya, role: "employee" },
    { empId: "EMP003", user: amit, role: "employee" },
    { empId: "EMP004", user: sneha, role: "employee" },
  ];
  for (const item of empSeeds) {
    const exists = await Emp.findOne({ empId: item.empId });
    if (!exists) {
      await Emp.create({
        empId: item.empId,
        empName: item.user.name,
        empSkills: item.user.skills,
        email: item.user.email,
        department: item.user.department,
        managerId: item.user.managerId,
        role: item.role,
        userId: item.user._id,
      });
    }
  }

  // 3. Departments
  const deptDefs = [
    { name: "Engineering", description: "Full-stack product engineering & QA", managerId: mgrEng._id },
    { name: "Design", description: "Product design, UX research & brand systems", managerId: mgrDesign._id },
    { name: "Operations", description: "People ops, compliance & delivery coordination", managerId: admin._id },
  ];
  for (const d of deptDefs) {
    await Department.updateOne(
      { name: d.name },
      { $setOnInsert: { ...d, createdBy: admin._id } },
      { upsert: true }
    );
  }

  // 4. Projects
  const projDefs = [
    {
      name: "Employee Portal v2",
      description: "Redesign dashboards for Admin, Manager, and Employee workflows.",
      department: "Engineering",
      managerId: mgrEng._id,
      status: "active",
      dueDate: daysFromNow(14),
      color: "#4F46E5",
      createdBy: admin._id,
    },
    {
      name: "AI Task Intelligence",
      description: "Integrate Gemini AI breakdown, smart priority, and automated reports.",
      department: "Engineering",
      managerId: mgrEng._id,
      status: "active",
      dueDate: daysFromNow(21),
      color: "#7C3AED",
      createdBy: mgrEng._id,
    },
    {
      name: "Brand Design System",
      description: "Unified component library, color tokens, and responsive patterns.",
      department: "Design",
      managerId: mgrDesign._id,
      status: "active",
      dueDate: daysFromNow(10),
      color: "#0EA5E9",
      createdBy: mgrDesign._id,
    },
  ];
  const projects = {};
  for (const p of projDefs) {
    let doc = await Project.findOne({ name: p.name });
    if (!doc) doc = await Project.create(p);
    projects[p.name] = doc;
  }

  // 5. Tasks (only seed sample tasks if none exist with our sample marker or count === 0)
  const sampleTasks = [
    {
      taskTitle: "Implement role-based auth middleware",
      taskDesc: "Enforce admin, manager, and employee permissions across all Express API routes.",
      assignedTo: priya._id,
      assignedEmp: priya.name,
      assignedBy: mgrEng._id,
      managerId: mgrEng._id,
      projectId: projects["Employee Portal v2"]._id,
      priority: "urgent",
      status: "done",
      approvalStatus: "approved",
      approvedBy: mgrEng._id,
      approvedAt: daysFromNow(-2),
      completedAt: daysFromNow(-2),
      dueDate: daysFromNow(-3),
      estimatedHours: 6,
      estimatedTime: "6 hours",
      actualHours: 5.5,
      subtasks: [
        { title: "Verify JWT signature & live user status", completed: true, estimatedHours: 2 },
        { title: "Add authorize(...roles) guard", completed: true, estimatedHours: 2 },
        { title: "Test 403 responses for unauthorized access", completed: true, estimatedHours: 2 },
      ],
      comments: [
        { userId: priya._id, userName: priya.name, userRole: "user", text: "Completed and tested with Postman.", createdAt: daysFromNow(-2) },
        { userId: mgrEng._id, userName: mgrEng.name, userRole: "manager", text: "Looks solid. Approved!", createdAt: daysFromNow(-2) },
      ],
    },
    {
      taskTitle: "Build responsive Manager Dashboard KPIs",
      taskDesc: "Display team members, assigned tasks, completion rate, and Recharts analytics.",
      assignedTo: rahul._id,
      assignedEmp: rahul.name,
      assignedBy: mgrEng._id,
      managerId: mgrEng._id,
      projectId: projects["Employee Portal v2"]._id,
      priority: "high",
      status: "review",
      approvalStatus: "pending",
      dueDate: daysFromNow(1),
      estimatedHours: 8,
      estimatedTime: "6-8 hours",
      actualHours: 7,
      subtasks: [
        { title: "Create KPI summary cards", completed: true, estimatedHours: 2 },
        { title: "Integrate weekly progress AreaChart", completed: true, estimatedHours: 3 },
        { title: "Add employee productivity bar chart", completed: true, estimatedHours: 2 },
      ],
      comments: [
        { userId: rahul._id, userName: rahul.name, userRole: "user", text: "Submitted for manager review with mobile layout verified.", createdAt: new Date() },
      ],
    },
    {
      taskTitle: "Integrate Gemini AI task breakdown endpoint",
      taskDesc: "Break large tasks into 5-6 actionable subtasks with hour estimates.",
      assignedTo: priya._id,
      assignedEmp: priya.name,
      assignedBy: mgrEng._id,
      managerId: mgrEng._id,
      projectId: projects["AI Task Intelligence"]._id,
      priority: "high",
      status: "in-progress",
      dueDate: daysFromNow(3),
      estimatedHours: 5,
      estimatedTime: "4-6 hours",
      actualHours: 3,
      subtasks: [
        { title: "Draft structured JSON prompt", completed: true, estimatedHours: 1 },
        { title: "Add deterministic fallback when rate-limited", completed: true, estimatedHours: 2 },
        { title: "Expose POST /api/task/ai/breakdown", completed: false, estimatedHours: 2 },
      ],
    },
    {
      taskTitle: "Write API regression tests for task ownership",
      taskDesc: "Ensure employees cannot read or update another employee's task by changing task ID.",
      assignedTo: amit._id,
      assignedEmp: amit.name,
      assignedBy: mgrEng._id,
      managerId: mgrEng._id,
      projectId: projects["Employee Portal v2"]._id,
      priority: "urgent",
      status: "in-progress",
      dueDate: daysFromNow(-1), // Intentionally overdue
      estimatedHours: 4,
      estimatedTime: "4 hours",
      actualHours: 2,
    },
    {
      taskTitle: "Add drag-and-drop Kanban status updates",
      taskDesc: "Allow smooth task movement between To Do, In Progress, In Review, and Completed.",
      assignedTo: rahul._id,
      assignedEmp: rahul.name,
      assignedBy: mgrEng._id,
      managerId: mgrEng._id,
      projectId: projects["Employee Portal v2"]._id,
      priority: "medium",
      status: "done",
      approvalStatus: "approved",
      approvedBy: mgrEng._id,
      approvedAt: daysFromNow(-1),
      completedAt: daysFromNow(-1),
      dueDate: daysFromNow(0),
      estimatedHours: 4,
      estimatedTime: "4 hours",
      actualHours: 3.5,
    },
    {
      taskTitle: "Design approval queue wireframe & empty states",
      taskDesc: "Create clean card layouts for pending task reviews and feedback notes.",
      assignedTo: sneha._id,
      assignedEmp: sneha.name,
      assignedBy: mgrDesign._id,
      managerId: mgrDesign._id,
      projectId: projects["Brand Design System"]._id,
      priority: "medium",
      status: "review",
      approvalStatus: "pending",
      dueDate: daysFromNow(2),
      estimatedHours: 5,
      estimatedTime: "4-5 hours",
      actualHours: 4.5,
    },
    {
      taskTitle: "Audit Tailwind color contrast & accessibility",
      taskDesc: "Verify Indigo/Slate contrast ratios on light cards and dark navy sidebar.",
      assignedTo: sneha._id,
      assignedEmp: sneha.name,
      assignedBy: mgrDesign._id,
      managerId: mgrDesign._id,
      projectId: projects["Brand Design System"]._id,
      priority: "low",
      status: "todo",
      dueDate: daysFromNow(6),
      estimatedHours: 3,
      estimatedTime: "2-3 hours",
      actualHours: 0,
    },
    {
      taskTitle: "Test CSV report export with special characters",
      taskDesc: "Validate quoting for commas and quotes in task titles and project names.",
      assignedTo: amit._id,
      assignedEmp: amit.name,
      assignedBy: mgrEng._id,
      managerId: mgrEng._id,
      projectId: projects["AI Task Intelligence"]._id,
      priority: "low",
      status: "todo",
      dueDate: daysFromNow(5),
      estimatedHours: 2,
      estimatedTime: "2 hours",
      actualHours: 0,
    },
    {
      taskTitle: "Configure AI risk detection summary prompt",
      taskDesc: "Highlight overdue deliverables and approval bottlenecks in executive insights.",
      assignedTo: priya._id,
      assignedEmp: priya.name,
      assignedBy: admin._id,
      managerId: mgrEng._id,
      projectId: projects["AI Task Intelligence"]._id,
      priority: "medium",
      status: "done",
      approvalStatus: "approved",
      approvedBy: mgrEng._id,
      approvedAt: daysFromNow(-4),
      completedAt: daysFromNow(-4),
      dueDate: daysFromNow(-4),
      estimatedHours: 3,
      estimatedTime: "3 hours",
      actualHours: 3,
    },
  ];

  let createdTasks = 0;
  for (const t of sampleTasks) {
    const exists = await Task.findOne({ taskTitle: t.taskTitle });
    if (!exists) {
      await Task.create(t);
      createdTasks += 1;
    }
  }
  console.log(`  + Seeded ${createdTasks} new task(s)`);

  // 6. Seed notifications if none exist
  if ((await Notification.countDocuments()) === 0) {
    await Notification.insertMany([
      {
        userId: mgrEng._id,
        title: "Task Ready for Approval",
        message: 'Rahul Verma submitted "Build responsive Manager Dashboard KPIs" for review.',
        type: "approval",
      },
      {
        userId: rahul._id,
        title: "Task Approved",
        message: '"Add drag-and-drop Kanban status updates" was approved by Neha Kulkarni.',
        type: "approval",
      },
      {
        userId: amit._id,
        title: "Overdue Task Reminder",
        message: '"Write API regression tests for task ownership" is past its due date.',
        type: "task",
      },
      {
        userId: admin._id,
        title: "Workspace Ready",
        message: "Sample departments, projects, managers, and tasks have been seeded.",
        type: "system",
      },
    ]);
    console.log("  + Seeded sample notifications");
  }

  // 7. Seed activity logs if none exist
  if ((await ActivityLog.countDocuments()) === 0) {
    await ActivityLog.insertMany([
      {
        actorId: admin._id,
        actorName: admin.name,
        actorRole: "admin",
        action: "Created department",
        entityType: "department",
        details: "Engineering, Design, and Operations",
        createdAt: daysFromNow(-5),
      },
      {
        actorId: mgrEng._id,
        actorName: mgrEng.name,
        actorRole: "manager",
        action: "Approved task",
        entityType: "task",
        details: "Implement role-based auth middleware",
        createdAt: daysFromNow(-2),
      },
      {
        actorId: rahul._id,
        actorName: rahul.name,
        actorRole: "user",
        action: "Changed task status to review",
        entityType: "task",
        details: "Build responsive Manager Dashboard KPIs",
        createdAt: daysFromNow(0),
      },
    ]);
    console.log("  + Seeded sample activity logs");
  }

  console.log("\nSeed complete! Demo accounts (password for all: Pass@123):");
  console.log("  Admin   : admin@taskflow.local");
  console.log("  Manager : manager@taskflow.local  (Engineering team: Rahul, Priya, Amit)");
  console.log("  Manager : design.manager@taskflow.local  (Design team: Sneha)");
  console.log("  Employee: rahul@taskflow.local");
  console.log("  Employee: priya@taskflow.local");
  console.log("  Employee: amit@taskflow.local");
  console.log("  Employee: sneha@taskflow.local");

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
