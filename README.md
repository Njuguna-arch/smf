# EduSphere Frontend — Portal & UI Documentation

EduSphere Frontend is a single-page web application (SPA) built with **React 19**, **Vite (Rolldown)**, **Material-UI (MUI)**, **React Router v7**, and **Recharts**. It provides dedicated portal experiences tailored for **Students**, **Teachers**, **School Administrators**, and **SuperAdmins** for Liskan Joy Academy.

---

## 1. Tech Stack & Dependencies

- **Framework:** React `19.2.0`
- **Build Tool:** Vite (Rolldown-Vite `7.2.5`) with Fast Refresh
- **Routing:** React Router DOM `v7.13.0`
- **UI Components & Icons:** `@mui/material` `v7.3.7`, `@mui/icons-material`, Emotion
- **Charts & Data Visualization:** `recharts` `v3.7.0`
- **PDF Generation & Export:** `jspdf` `v4.2.1`, `html2canvas`
- **HTTP Client:** `axios` `v1.13.2` with request interceptors & automatic JWT bearer token handling
- **Token Handling:** `jwt-decode` `v4.0.0`
- **Video Playback:** `react-player` `v3.4.0`

---

## 2. Directory Structure

```text
EduSphere-frontend/
├── public/
│   ├── uploads/                    # Static image assets (e.g., liskan.jpg)
│   └── vite.svg
├── src/
│   ├── assets/                     # Logos, branding icons, styles
│   ├── components/
│   │   ├── AddQuizForm.jsx         # Teacher quiz creator
│   │   ├── ExamTable.jsx           # Tabular exam results component
│   │   ├── Navbar.jsx              # Navigation header
│   │   ├── ProtectedRoute.jsx      # Role-based route authorization gate
│   │   ├── Sidebar.jsx             # Responsive dashboard sidebar
│   │   ├── StudentSelector.jsx     # Student dropdown with search
│   │   └── TeacherUploadVideo.jsx  # Learning video upload dialog
│   ├── context/
│   │   └── UserContext.jsx         # React Context for global user & auth state
│   ├── layouts/
│   │   ├── AdminLayout.jsx         # Admin shell & sidebar
│   │   ├── StudentLayout.jsx       # Student shell & navigation
│   │   ├── SuperAdminLayout.jsx    # SuperAdmin management shell
│   │   └── TeacherLayout.jsx       # Teacher shell & class selector
│   ├── pages/
│   │   ├── AdminDashboard.jsx      # Metrics, charts, performance aggregates
│   │   ├── Announcements.jsx       # Publish notices & SMS alerts
│   │   ├── ExamResults.jsx         # Quick exam viewer
│   │   ├── LoginPage.jsx           # Portal login (students, teachers, admins)
│   │   ├── ManageUsers.jsx         # Student & teacher directory CRUD
│   │   ├── Profile.jsx             # Student profile, bio, school motto
│   │   ├── Quizzes.jsx             # Student interactive quiz taker
│   │   ├── Sentbox.jsx             # SMS outbox audit & status tracker
│   │   ├── StudentAnnouncements.jsx# Student noticeboard
│   │   ├── StudentDiscipline.jsx   # Student disciplinary incident tracker
│   │   ├── StudentExamResults.jsx  # CBE Exam report cards & PDF softcopy download
│   │   ├── StudentQuizzesPage.jsx  # Teacher quiz management & student attempts
│   │   ├── SuperAdminDashboard.jsx # Multi-tenant school manager & log auditor
│   │   ├── SuperAdminLoginPage.jsx # SuperAdmin dedicated sign-in
│   │   ├── TeacherDashboard.jsx    # Class performance charts & mark uploads
│   │   ├── TeacherDiscipline.jsx   # Record student discipline comments
│   │   ├── TeacherExamResults.jsx  # CSV mark entry & exam upload
│   │   └── Videos.jsx              # Educational video library
│   ├── routes/                     # Specialized routing configuration
│   ├── services/
│   │   ├── adminService.js         # Admin API calls (stats, messages, logs)
│   │   ├── api.js                  # Axios instance with baseURL & JWT interceptor
│   │   ├── authService.js          # Login, logout, getCurrentUser, token helper
│   │   ├── disciplineService.js    # Disciplinary record endpoints
│   │   ├── examService.js          # Exam fetch, CSV uploads, PDF streams
│   │   ├── quizService.js          # Quizzes, submissions, grading
│   │   ├── studentService.js       # Student profile & progress
│   │   ├── teacherService.js       # Teacher class metrics & performance
│   │   └── videoService.js         # Educational video uploads & streaming
│   ├── App.jsx                     # Route registry & ProtectedRoute guards
│   ├── config.js                   # API_BASE_URL resolution & avatar helpers
│   ├── index.css                   # Global styles & resets
│   ├── main.jsx                    # React root entry point
│   └── theme.js                    # Custom Material-UI theme palette
├── index.html
├── package.json
├── vercel.json                     # Vercel SPA rewrite configuration
├── vite.config.js
└── README.md
```

---

## 3. Environment & Configuration

The application dynamically configures its backend endpoint via [`src/config.js`](file:///C:/Users/pc%20owner/Documents/EduSphere-frontend/src/config.js):

```javascript
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://school-management-backend-w500.onrender.com";
```

### Local Development Setup:
Create a `.env` file in the frontend root:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 4. Role-Based Routing & Authorization

Access to all portal routes is strictly gated using [`ProtectedRoute.jsx`](file:///C:/Users/pc%20owner/Documents/EduSphere-frontend/src/components/ProtectedRoute.jsx), inspecting the authenticated user's role:

| Portal | URL Prefix | Allowed Roles | Key Features |
| :--- | :--- | :--- | :--- |
| **Student** | `/student/*` | `student` | Profile, CBE Exam Report Cards, Online Quizzes, Learning Videos, Noticeboard, Discipline log. |
| **Teacher** | `/teacher/*` | `teacher` | Class Performance charts, CSV Mark Sheets Upload, Quiz Generator, Disciplinary Comments, Video upload. |
| **Admin** | `/admin/*` | `admin` | School-wide Performance Analytics, User Directory CRUD, Bulk SMS announcements, SMS Sentbox. |
| **SuperAdmin**| `/superadmin/*`| `superadmin` | Register new schools, provision admins, inspect system activity logs, manage school settings. |

---

## 5. Official Exam Report Card & PDF Engine

The Exam Results portal ([`StudentExamResults.jsx`](file:///C:/Users/pc%20owner/Documents/EduSphere-frontend/src/pages/StudentExamResults.jsx)) offers a comprehensive CBE report card with a 3-tier resilient PDF download mechanism:

1. **Tier 1 (Server-Side High Fidelity):** Calls `POST /api/exams/student-report` to generate an official PDFKit vector document with dark-green branding (`#2e7d32`), official school header (**`LISKAN JOY ACADEMY`**), student full name, admission number, session, CBE points, remarks, and dynamic **Position / Rank** calculated across peers in that class.
2. **Tier 2 (Direct Route Fallback):** Calls `GET /api/exams/:admissionNumber/:examType/:term/:year/pdf`.
3. **Tier 3 (Client-Side Vector jsPDF):** In offline or network-constrained scenarios, generates an identical client-side A4 vector PDF directly in the browser with `jsPDF`.
4. **Tier 4 (Print Dialog):** Formatted HTML printable window for direct physical printing.

---

## 6. Build & Deployment Commands

```bash
# Install dependencies
npm.cmd install

# Start development server on http://localhost:5173
npm.cmd run dev

# Run production build (outputs to /dist)
npm.cmd run build

# Preview production build locally
npm.cmd run preview
```

### Deployment on Vercel:
A [`vercel.json`](file:///C:/Users/pc%20owner/Documents/EduSphere-frontend/vercel.json) configuration is included to ensure client-side React Router rewrites route all requests to `/index.html`.
