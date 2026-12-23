# TaskFlow — Most Asked Project Questions & Answers (Interview / Viva Guide)

> Ready-to-use Q&A covering architecture, role-based security, MongoDB design, Gemini AI integration, frontend engineering, challenges solved, and future improvements—tailored directly to the **TaskFlow** codebase.

---

## 60-Second Project Pitch

> "I built **TaskFlow**, a full-stack, role-based AI Task Management System using **React**, **Tailwind CSS**, **Node.js/Express**, **MongoDB Atlas**, and the **Google Gemini API**. Unlike simple to-do apps, it models a real organization with three roles—**Admin**, **Manager**, and **Employee**—where all permissions and ownership checks are strictly enforced on the backend. Managers can break down large tasks into subtasks using Gemini AI, assign them to their own team, track progress on a drag-and-drop Kanban board, and approve completed work before it closes. It also includes analytics dashboards, CSV report exports, in-app notifications, audit logs, dynamic departments, and full password management."

---

## 1. Project Overview & Purpose

### Q1. What problem does this project solve?
Most basic task apps give every user the same flat list. In real teams:
- Admins lack visibility across departments, managers, and overdue work.
- Managers cannot isolate their own team's workload or verify completed tasks before closing them.
- Employees lack focus on personal deadlines and spend time breaking down ambiguous tasks.

TaskFlow solves this with **role-scoped dashboards**, a **task review/approval workflow**, **backend-enforced security**, and **practical Gemini AI assistance**.

### Q2. Who are the three roles and what is the core difference?
| Role | Scope | Core Actions |
| --- | --- | --- |
| **Admin** | Entire organization | Manage managers & employees, assign employees to managers, manage departments, view all projects/tasks/logs, reset user passwords, delete users |
| **Manager** | Assigned team only (`managerId`) | View own team, create/assign tasks to own team, create projects, approve or return tasks in **In Review**, view team analytics & AI insights |
| **Employee (`user`)** | Own tasks only | Update status (`todo` → `in-progress` → `review`), log actual hours, toggle subtasks, add comments, use calendar & AI suggestions |

---

## 2. Architecture & Technology Stack

### Q3. Why did you choose the MERN stack (MongoDB, Express, React, Node.js)?
- **JavaScript end-to-end**: One language across UI, API, and database queries speeds up development and reduces context switching.
- **MongoDB / Mongoose**: Flexible document modeling fits embedded `subtasks` and `comments` inside a task while keeping clean `ObjectId` references for `managerId`, `assignedTo`, and `projectId`.
- **Express 5**: Lightweight, modular router/controller structure with centralized error handling.
- **React 19 + Vite 7**: Fast HMR during development and clean component architecture for reusable modals, badges, charts, and role views.

### Q4. Why did you use Tailwind CSS, Recharts, and Lucide React?
- **Tailwind CSS**: Rapid, consistent design system (`#F8FAFC` light background, `#0F172A` dark navy sidebar, Indigo/Violet primary accents) that adapts cleanly to desktop, tablet, and mobile.
- **Recharts**: Composable React chart library for responsive Area (weekly velocity), Donut (status breakdown), Bar (employee productivity & departments), and Line charts.
- **Lucide React**: Lightweight, uniform vector icons.

### Q5. How does the frontend communicate with the backend?
All API calls go through a single helper in `frontend/src/Api.js`, which reads `import.meta.env.VITE_API_URL` (falling back to the deployed Render URL), attaches the `Authorization: Bearer <token>` header, parses responses safely, and throws meaningful errors on non-2xx responses.

---

## 3. Authentication, Security & RBAC

### Q6. How is authentication implemented?
- On signup/login, passwords are hashed/verified using **bcryptjs** (cost factor 10).
- The backend signs a **7-day JWT** containing user metadata and sends it to the client.
- Every protected route runs the `protect` middleware (`backend/middleware/auth.js`), which:
  1. Checks for a `Bearer` token and verifies its signature.
  2. Queries MongoDB for the **live** user document (`role`, `managerId`, `department`, `isActive`).
  3. Rejects deactivated accounts (`403`) or deleted users (`401`).

**Why query the DB in `protect`?** So that if an Admin changes someone's role, reassigns their manager, or deactivates their account, the change takes effect **immediately** without waiting for the JWT to expire.

### Q7. How do you prevent an employee from accessing another employee's task by changing the ID in the URL (IDOR)?
In `backend/controller/taskController.js`, every single-task route (`GET /api/task/:id`, `PUT /api/task/:id`, comments, subtasks, approval, delete) calls `canAccessTask(req.user, task)`:
- **Admin**: allowed.
- **Manager**: allowed only if `task.managerId === user.id`, `task.assignedBy === user.id`, or `task.assignedTo` belongs to the manager's team.
- **Employee**: allowed only if `task.assignedTo === user.id`.

If the check fails, the server immediately returns **`403 Forbidden`**. Hiding buttons on the frontend is only for UX—actual security is enforced on the API.

### Q8. Can an employee mark their own task directly as "Completed"?
No. On `PUT /api/task/:id`, employees are restricted to `todo`, `in-progress`, or `review` (and `actualHours`). Sending `status: "done"` returns `403 Forbidden`. Employees submit tasks for review, and a Manager/Admin approves (`done`) or returns (`in-progress`) them with optional feedback.

### Q9. What is the difference between `401 Unauthorized` and `403 Forbidden` in your API?
- **`401 Unauthorized`**: Missing, invalid, or expired JWT token (or wrong login credentials).
- **`403 Forbidden`**: Valid authenticated user, but insufficient role or ownership permission (e.g., Manager trying to create users, Employee reading another employee's task).

### Q10. How does your password management (Change, Forgot, Reset) work?
- **Change Own Password (`PUT /api/auth/change-password`)**: Verifies the current password with `bcrypt.compare`, validates minimum length (6 chars), hashes the new password, and logs the event.
- **Forgot / Reset Password (`POST /api/auth/forgot-password` & `/reset-password`)**: Generates a random token, stores only its **SHA-256 hash** in MongoDB with a 15-minute expiry (`select: false` so it is never leaked in queries), verifies the hash on reset, and clears the token immediately after use.
- **Admin Reset (`PUT /api/users/:id/reset-password`)**: `adminOnly` endpoint allowing Admins to set a temporary password (UI includes a random password generator + copy button) and send an in-app notification.

### Q11. What about allowing anyone to choose "Admin" or "Manager" during public registration?
For demos and local testing, the **Join As** selector lets you test Admin, Manager, and Employee workflows immediately—while still enforcing strict role boundaries once signed in (e.g., registering as Manager grants *only* Manager access). **In a public production deployment**, I would lock Admin/Manager self-registration behind an invite code or Admin-only creation (`POST /api/users`).

---

## 4. Database Design (MongoDB & Mongoose)

### Q12. What are the main collections and how do they relate?
- `users`: Central identity table with `role`, `department`, `departmentId`, and `managerId` (self-referencing `ObjectId` pointing to the user's Manager).
- `departments`: Organization units (`name`, `managerId`).
- `projects`: Groups tasks under a `managerId` and `department`.
- `tasks`: Core work items referencing `assignedTo`, `assignedBy`, `managerId`, and `projectId`, with embedded `subtasks[]` and `comments[]`.
- `notifications`: Per-user alerts linked to `relatedTaskId`.
- `activitylogs`: Immutable-style audit trail (`actorId`, `action`, `entityType`, `details`).
- `emps`: Backward-compatible employee directory synced with `users`.

### Q13. Why is `managerId` so important in the schema?
It establishes the reporting hierarchy. Every manager query—team directory, team tasks, approval queue, analytics KPIs, and activity logs—uses `managerId` to isolate data securely to that manager's team without hardcoding team lists.

### Q14. Why did you embed `subtasks` and `comments` inside `Task` instead of separate collections?
For the expected task size (typically 5–20 subtasks/comments per task), embedding gives atomic single-query reads/writes when opening a task modal and avoids extra `$lookup` joins. If comment threads or attachment logs grew very large (thousands per task), moving them to a separate collection with a `taskId` index would be the next step.

### Q15. Which database indexes did you add and why?
- `User`: `{ role: 1, managerId: 1 }` — speeds up fetching a manager's team or listing all managers.
- `Task`: `{ assignedTo: 1, status: 1 }`, `{ managerId: 1, status: 1 }`, `{ dueDate: 1, status: 1 }` — speeds up dashboards, overdue checks, and Kanban filtering.
- `Notification`: `{ userId: 1, createdAt: -1 }` — fast newest-first notification bell queries.
- `ActivityLog`: `{ createdAt: -1 }` — fast audit timeline sorting.

### Q16. How do dynamic departments work during registration?
`Register.jsx` fetches `GET /api/departments/public` on mount to populate the dropdown directly from MongoDB. Users can also pick **+ Other (enter custom department)**; on submit, `authController.register` looks up the department case-insensitively or creates it in the `departments` collection and links `departmentId` automatically.

---

## 5. Gemini AI Integration

### Q17. What AI features are built into TaskFlow?
1. **AI Task Suggestions**: Generates 5 concise bullet points for a task description from its title.
2. **AI Task Breakdown**: Splits a large task (e.g., *"Develop an employee management module"*) into 5–6 structured subtasks with hour estimates, saved with one click.
3. **Smart Task Prioritization**: Recommends `low | medium | high | urgent` and estimated hours based on title, description, and deadline distance.
4. **AI Performance Summary**: Summarizes completion rate, workload, and next action for the logged-in role.
5. **AI Risk Detection**: Flags overdue tasks, high-priority backlogs, and approval bottlenecks.
6. **AI Daily Planner**: Suggests a time-blocked daily schedule prioritizing urgent/overdue items.
7. **AI Weekly Report Generator**: Drafts structured status updates.

### Q18. What happens if Gemini API hits a rate limit (`429`), timeout, or `404` model error?
Every AI function in `backend/services/aiServices.js` wraps the Gemini call in error handling with a **deterministic fallback** that computes real output from the user's actual task metrics/deadlines and returns `source: "fallback"` (versus `source: "gemini"`). The UI labels which source responded so the app never breaks during demos or outages. Also, during testing we discovered `gemini-3.6-flash` and `gemini-2.5-flash` returned `404` for our key, so we switched the default to `gemini-3-flash-preview` (configurable via `GEMINI_MODEL`).

### Q19. Why should AI only *suggest* actions rather than auto-assigning or auto-closing tasks?
AI can misjudge team capacity, hidden dependencies, or code quality. Keeping **human-in-the-loop approval** ensures managers review subtasks, verify priorities, and approve completed work—making the system trustworthy for real business workflows.

---

## 6. Challenges Faced & Lessons Learned

### Q20. What were the biggest bugs or challenges you faced while building/upgrading this project?
1. **Unstyled dashboard after Tailwind upgrade**: `frontend/src/main.jsx` was missing `import "./index.css"`, so Vite never bundled the Tailwind styles. Adding the import immediately fixed the layout (`40+ kB` compiled CSS).
2. **Hardcoded API URL**: Multiple pages pointed directly to the Render deployment, making local testing fail against local changes. Centralizing everything in `frontend/src/Api.js` with `VITE_API_URL` solved it.
3. **Legacy schema/controller typos**: Caught and fixed `assingedTo` → `assignedTo` (`Task.js`), `requied` → `required` (`Emp.js`), and `update`/`updated`/`stattus` typos (`empController.js`).
4. **Enforcing backend-level RBAC**: Needed strict `canAccessTask()` checks so changing an ID in the URL couldn't leak another employee's or team's tasks.
5. **Gemini model availability**: Tested live models via the Gemini `/models` endpoint after `404` errors and updated to `gemini-3-flash-preview` with graceful fallbacks.
6. **Preventing duplicate seed records**: Wrote an idempotent `backend/seed.js` script that checks existing records before inserting demo users, departments, projects, and tasks.

### Q21. How did you test and verify the backend permissions?
Ran automated HTTP verification checks against the live local Express server + MongoDB Atlas across Admin, Engineering Manager, Design Manager, and Employees, confirming:
- `200` for authorized role/team reads and updates.
- `403` when a Manager tries to create users or assign tasks to another manager's employee.
- `403` when an Employee tries to list users, create tasks, read another employee's task by ID, or mark a task directly `done`.
- `npm run build` passes cleanly on the frontend, and `node --check` passes across backend files.

---

## 7. Future Improvements

### Q22. What would you improve next to make this production/enterprise-grade?
- **Security**: Access + HTTP-only refresh tokens, invite-gated Admin/Manager signup, `helmet`, `express-rate-limit`, and `zod`/`express-validator` input validation.
- **Email & Real-Time**: **Nodemailer** for Forgot Password and assignment emails (removing the dev reset-token echo in production), plus **Socket.IO** for live Kanban and notification updates.
- **File Uploads**: **Cloudinary** or S3 attachments on tasks.
- **Testing & Docs**: **Jest/Vitest + Supertest** integration tests and **Swagger/OpenAPI** interactive API docs.
- **Performance**: React `lazy()` code-splitting to bring the main Vite bundle under 500 kB.
- **Optional Vault**: An AES-256-GCM encrypted team credential vault for shared project logins/keys.

---

## 8. Quick Reference: Demo Accounts (Password: `Pass@123`)
- **Admin**: `admin@taskflow.local`
- **Manager (Engineering)**: `manager@taskflow.local`
- **Manager (Design)**: `design.manager@taskflow.local`
- **Employees**: `rahul@taskflow.local`, `priya@taskflow.local`, `amit@taskflow.local`, `sneha@taskflow.local`
