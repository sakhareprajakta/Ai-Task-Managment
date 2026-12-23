# TaskFlow — AI Task Management System Documentation

> A full-stack, role-based task management platform powered by **React**, **Node.js/Express**, **MongoDB Atlas**, and **Google Gemini AI**, designed for clear collaboration between **Admins**, **Managers**, and **Employees**.

---

## 1. Why This Project Was Built

Traditional to-do lists break down inside real teams because everyone sees the same flat list, managers have no visibility into team capacity or approvals, and employees spend too much time figuring out *what to work on next*.

**TaskFlow** was built to solve these problems in one clean workspace:
- **Clear Accountability & Hierarchy**: Admins oversee the whole organization, Managers lead their assigned teams (`managerId`), and Employees focus solely on their assigned work.
- **Backend-Enforced Security**: Permissions are enforced inside Express controllers and middleware on every request—not just hidden on the frontend.
- **Approval Workflow**: Completed employee tasks pass through **In Review** so Managers verify quality before marking them **Completed**.
- **Practical AI Assistance**: Uses **Google Gemini** to break large tasks into subtasks, recommend priorities and estimated hours, detect delivery risks, draft daily plans, and summarize team progress—always keeping humans in control of final decisions.

---

## 2. Technology Stack

### Frontend (`frontend/`)
| Technology | Purpose |
| --- | --- |
| **React 19** + **Vite 7** | Fast SPA architecture and production bundling |
| **React Router DOM 7** | Client-side routing (`/`, `/register`, `/dashboard`) and protected routes |
| **Tailwind CSS 3** | Clean light-theme UI (`#F8FAFC` background, white cards, `#0F172A` dark navy sidebar, Indigo/Violet accents) |
| **Recharts** | Interactive Area, Donut, Bar, and Line analytics charts |
| **Lucide React** | Consistent, crisp outline iconography |
| **Inter Font** | Clean, readable dashboard typography |

### Backend (`backend/`)
| Technology | Purpose |
| --- | --- |
| **Node.js** + **Express 5** | REST API server and centralized error handling |
| **MongoDB Atlas** + **Mongoose 9** | Document database with schemas, references, and indexes |
| **JWT (`jsonwebtoken`)** | Stateless authentication (`Authorization: Bearer <token>`) |
| **bcryptjs** | Salted password hashing (cost factor 10) |
| **Google Gemini API** (via `axios`) | AI task suggestions, breakdown, smart prioritization, risk detection, daily planner, and weekly reports (`gemini-3-flash-preview` with deterministic fallback) |
| **dotenv** & **cors** | Environment configuration and cross-origin support |

---

## 3. System Architecture & End-to-End Flow

```mermaid
flowchart LR
    U[User Browser] -->|React + Tailwind UI| FE["Frontend (Vite :5173)"]
    FE -->|REST JSON + Bearer JWT| BE["Express API (:5000)"]
    BE -->|protect + authorize middleware| CTRL["Controllers (RBAC + Ownership)"]
    CTRL -->|Mongoose ODM| DB[(MongoDB Atlas)]
    CTRL -->|Prompt + Fallback| AI["Gemini API"]
```

### Authentication & Role Registration Flow
1. User registers on `/register`, selecting **Employee**, **Manager**, or **Admin**, and picks an existing department loaded dynamically from `GET /api/departments/public` (or enters a custom department, which is automatically created in MongoDB).
2. Password is hashed with `bcryptjs` and saved in the `users` collection.
3. On login (`POST /api/auth/login`), the API verifies credentials, checks `isActive`, and issues a 7-day JWT.
4. Every protected API call runs through `protect` middleware (`backend/middleware/auth.js`), which verifies the JWT **and** loads the live user record (`role`, `managerId`, `department`, `isActive`) from MongoDB so deactivated accounts or changed roles take effect immediately.
5. **Password Management**:
   - Users change their own password in **Profile & Settings** (`PUT /api/auth/change-password`).
   - Forgot Password flow (`POST /api/auth/forgot-password` → `POST /api/auth/reset-password`) uses a SHA-256 hashed, 15-minute expiring token.
   - Admins can reset any user's password from **Team & Managers** (`PUT /api/users/:id/reset-password`).

---

## 4. How Each Role Works (Workflows & Permissions)

### A. Admin Workflow (Full Organization Control)
```mermaid
flowchart TD
    A[Admin Logs In] --> B[Organization Dashboard KPIs & Charts]
    B --> C[Create Departments]
    B --> D[Create / Edit Managers & Employees]
    D --> E[Assign Employees to Managers via managerId]
    B --> F[Create Projects & Tasks]
    F --> G[Approve / Monitor All Tasks & Logs]
    B --> H[Org Analytics + CSV Report Export]
    D --> I[Reset User Passwords / Deactivate / Delete]
```
- **Dashboard Overview**: Total Employees, Total Managers, Total Tasks, Active, Completed, Overdue, In Progress, Pending Approvals, Weekly Progress chart, Status Donut chart, Employee Productivity chart, and Top Employee Performance table.
- **Team & Managers**: Create Managers/Employees, assign employees to managers, edit roles/departments/active status, reset passwords with a strong password generator, or delete users.
- **Departments**: Create, view member counts, assign department heads, and delete departments.
- **Projects & All Tasks**: Full CRUD across the entire organization with Kanban drag-and-drop, Card Grid, and Table views.
- **Activity Logs & Org Analytics**: View complete audit trail, department-level comparison charts, and export CSV reports.

### B. Manager Workflow (Scoped to Assigned Team)
```mermaid
flowchart TD
    M[Manager Logs In] --> MD[Team Dashboard KPIs]
    MD --> MT[My Team - Only Assigned Employees]
    MD --> PT[Create Project & Assign Task to Own Team]
    PT --> AI[Use Gemini AI Breakdown & Smart Priority]
    AI --> AS[Review & Approve AI Subtasks]
    AS --> TR[Track Progress on Kanban / Calendar]
    TR --> AP[Task Approval Queue]
    AP -->|Approve| DN[Status -> Completed + Notify Employee]
    AP -->|Return with Note| IP[Status -> In Progress + Notify Employee]
```
- **Data Scoping**: Queries automatically filter by `managerId` / `assignedBy` / own team member IDs.
- **Security Enforcement**: Attempting to create users (`POST /api/users`), delete users, manage departments, or assign a task to an employee on **another** manager's team returns `403 Forbidden`.
- **Approval Authority**: Reviews tasks in **In Review** status and either approves (`done`) or returns them (`in-progress`) with feedback notes.

### C. Employee Workflow (Focused Personal Workspace)
```mermaid
flowchart TD
    E[Employee Logs In] --> ED[Personal Dashboard: Active, Due Today, Overdue, Completed]
    ED --> ET[My Tasks: Kanban / Cards / Table]
    ET --> EU[Update Progress, Actual Hours & Subtasks]
    EU --> EC[Add Comments & View Manager Feedback]
    EU --> ER[Submit for Manager Review]
    ER --> EN[Receive In-App Notification on Approval or Return]
```
- **Ownership Security**: Employees can only view, comment on, toggle subtasks on, or update **their own** tasks. Requesting another employee's task ID via `GET /api/task/:id` or `PUT /api/task/:id` returns `403 Forbidden`.
- **Review Guardrail**: Employees cannot mark a task directly as `done`—the API returns `403` and guides them to submit as `review` so their manager signs off.
- **Personal Tools**: Calendar deadline view, Personal Productivity charts, AI Suggestions, Notifications, and Profile & Password Management.

### Role Permissions Matrix (Enforced on Backend)
| Feature | Admin | Manager | Employee |
| --- | :---: | :---: | :---: |
| Create / edit / delete users | Yes | No (`403`) | No (`403`) |
| Reset user passwords | Yes | No (`403`) | No (`403`) |
| Manage departments | Yes | No (`403`) | No (`403`) |
| View all employees | Yes | Own team only | No (`403`) |
| Create & assign tasks | Yes | Own team only | No (`403`) |
| Update task status | Yes | Own team | Own tasks (`todo`/`in-progress`/`review`) |
| Approve completed tasks | Yes | Own team | No (`403`) |
| View analytics | Organization | Own team | Personal |

---

## 5. Database Collections & Key Relationships

| Collection | Model File | Key Fields & Purpose |
| --- | --- | --- |
| `users` | `backend/model/User.js` | `name`, `email`, `password`, `role`, `department`, `departmentId`, `managerId`, `skills`, `jobTitle`, `isActive`, `resetPasswordToken`, `resetPasswordExpires` |
| `emps` | `backend/model/Emp.js` | Backward-compatible employee directory synced with `users` |
| `departments` | `backend/model/Department.js` | `name`, `description`, `managerId`, `createdBy` |
| `projects` | `backend/model/Project.js` | `name`, `description`, `department`, `managerId`, `status`, `dueDate`, `color` |
| `tasks` | `backend/model/Task.js` | `taskTitle`, `taskDesc`, `assignedTo`, `assignedBy`, `managerId`, `projectId`, `priority`, `status`, `dueDate`, `estimatedHours`, `actualHours`, embedded `subtasks[]` & `comments[]`, `approvalStatus`, `approvalNote` |
| `notifications` | `backend/model/Notification.js` | Per-user real-time-style in-app alerts (`task`, `approval`, `team`, `ai`, `system`) |
| `activitylogs` | `backend/model/ActivityLog.js` | Accountability audit trail of who performed each action and when |

Compound indexes are added on `users` (`{ role, managerId }`), `tasks` (`{ assignedTo, status }`, `{ managerId, status }`, `{ dueDate, status }`), `notifications` (`{ userId, createdAt }`), and `activitylogs` (`{ createdAt }`).

---

## 6. Key Challenges Faced & How They Were Solved

| Challenge | Root Cause | Solution Implemented |
| --- | --- | --- |
| **Unstyled HTML dashboard on localhost** | `frontend/src/main.jsx` did not import `./index.css`, so Tailwind directives were never bundled | Added `import "./index.css"` in `main.jsx` and verified compiled CSS output (`40+ kB`) |
| **Frontend calling old deployed API instead of local backend** | API base URL was hardcoded to Render across multiple files | Centralized API helper in `frontend/src/Api.js` using `import.meta.env.VITE_API_URL` with local `frontend/.env` |
| **Legacy schema & controller bugs** | Typos such as `assingedTo` in `Task.js`, `requied` in `Emp.js`, and `update`/`updated`/`stattus` in `empController.js` | Fixed field names, added proper validation, HTTP status codes, and consistent error responses |
| **Cross-user / cross-team access risk** | Existing `getAllTask` / `updateTask` allowed any logged-in user to read/modify any task | Added `buildTaskScope()` and `canAccessTask()` in `taskController.js` checking role, `managerId`, and `assignedTo` on every route |
| **Gemini API model deprecation (`404`) & rate limits (`429`)** | `gemini-3.6-flash` and `gemini-2.5-flash` returned `404` for the active key | Queried available models, switched default to `gemini-3-flash-preview` (configurable via `GEMINI_MODEL`), and added structured fallback responses so AI features never crash the UI |
| **Hardcoded vs. dynamic departments during signup** | Static default department prevented matching org structure | Added public `GET /api/departments/public`, dynamic dropdown with custom-department creation in `Register.jsx`, and auto-linked `departmentId` on registration |
| **Duplicate demo data risk when seeding** | Running seed scripts repeatedly can duplicate accounts/tasks | Built an idempotent `backend/seed.js` script that checks existing records before inserting |

---

## 7. Future Improvements Roadmap

1. **Production Auth Hardening**:
   - Switch to short-lived access tokens + HTTP-only refresh token cookies.
   - Gate public Admin/Manager self-registration behind an Admin invite code or email approval before public production launch.
2. **Real Email Delivery (Nodemailer / Resend)**: Send Forgot Password links, task assignments, overdue reminders, and approval notifications via email (removing the dev reset-token echo in production).
3. **Real-Time Updates (Socket.IO)**: Push instant Kanban moves, comments, and notification badges without manual refresh.
4. **File Attachments (Cloudinary / S3)**: Upload screenshots, specs, and deliverables directly onto tasks.
5. **Security & Quality Tooling**:
   - Add `helmet`, `express-rate-limit`, and `zod`/`express-validator` request validation.
   - Add automated API tests with **Vitest/Jest + Supertest** and **Swagger/OpenAPI** documentation.
6. **Code-Splitting & Performance**: Use React `lazy()`/`Suspense` for heavy views (charts/calendar) to reduce the main Vite bundle below 500 kB.
7. **Encrypted Team Password Vault** (optional): Store shared environment/project credentials encrypted with AES-256-GCM and per-team access control.

---

## 8. Quick Local Setup Guide

```powershell
# 1. Start Backend (from TaskManager/backend)
npm install
npm run seed   # Optional: creates demo Admin, Managers, Employees, Projects & Tasks
npm start      # Runs on http://localhost:5000

# 2. Start Frontend (from TaskManager/frontend)
npm install
npm run dev    # Runs on http://localhost:5173
```

Ensure `backend/.env` contains `MONGO_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`, and `frontend/.env` contains `VITE_API_URL=http://localhost:5000/api`.

### Seeded Demo Accounts (Password: `Pass@123`)
- **Admin**: `admin@taskflow.local`
- **Engineering Manager**: `manager@taskflow.local` (team: Rahul, Priya, Amit)
- **Design Manager**: `design.manager@taskflow.local` (team: Sneha)
- **Employees**: `rahul@taskflow.local`, `priya@taskflow.local`, `amit@taskflow.local`, `sneha@taskflow.local`
