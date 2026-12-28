import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { UserProvider } from "./context/UserContext";

// Layouts
import StudentLayout from "./layouts/StudentLayout";
import TeacherLayout from "./layouts/TeacherLayout";
import AdminLayout from "./layouts/AdminLayout";
import SuperAdminLayout from "./layouts/SuperAdminLayout";

// Pages
import LoginPage from "./pages/LoginPage";
import SuperAdminLoginPage from "./pages/SuperAdminLoginPage";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import Profile from "./pages/Profile";
import Quizzes from "./pages/Quizzes";
import Videos from "./pages/Videos";
import StudentDiscipline from "./pages/StudentDiscipline";
import StudentExamResults from "./pages/StudentExamResults";
import StudentQuizzesPage from "./pages/StudentQuizzesPage";
import StudentAnnouncements from "./pages/StudentAnnouncements";
import StudentAttendance from "./pages/StudentAttendance";
import StudentFees from "./pages/StudentFees";

import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherExamResults from "./pages/TeacherExamResults";
import TeacherDiscipline from "./pages/TeacherDiscipline";
import TeacherAttendance from "./pages/TeacherAttendance";

// Admin Pages
import AdminDashboard from "./pages/AdminDashboard";
import AdminAttendance from "./pages/AdminAttendance";
import AdminFees from "./pages/AdminFees";
import ManageStudents from "./pages/ManageStudents";
import ManageStaff from "./pages/ManageStaff";
import Announcements from "./pages/Announcements";
import Sentbox from "./pages/Sentbox";

// Components
import ProtectedRoute from "./components/ProtectedRoute";
import TeacherUploadVideo from "./components/TeacherUploadVideo";
import AddQuizForm from "./components/AddQuizForm";
import AppearanceSettings from "./pages/AppearanceSettings";

function App() {
  return (
    <UserProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />

          {/* Student routes */}
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="profile" replace />} />

            <Route
              path="profile"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="quizzes"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <Quizzes />
                </ProtectedRoute>
              }
            />
            <Route
              path="exam-results"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentExamResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="videos"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <Videos />
                </ProtectedRoute>
              }
            />
            <Route
              path="discipline"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentDiscipline />
                </ProtectedRoute>
              }
            />
            <Route
              path="announcements"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentAnnouncements />
                </ProtectedRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="fees"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <StudentFees />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <AppearanceSettings />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Teacher routes */}
          <Route path="/teacher" element={<TeacherLayout />}>
            <Route
              index
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="exams"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherExamResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="discipline"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherDiscipline />
                </ProtectedRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="videos/upload"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherUploadVideo />
                </ProtectedRoute>
              }
            />
            <Route
              path="quizzes/add"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <AddQuizForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="quizzes"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <StudentQuizzesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <AppearanceSettings />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Admin routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="fees"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminFees />
                </ProtectedRoute>
              }
            />
            <Route
              path="students"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <ManageStudents />
                </ProtectedRoute>
              }
            />
            <Route
              path="staff"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <ManageStaff />
                </ProtectedRoute>
              }
            />
            <Route
              path="users"
              element={<Navigate to="/admin/students" replace />}
            />
            <Route
              path="announcements"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Announcements />
                </ProtectedRoute>
              }
            />
            <Route
              path="sentbox"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <Sentbox />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AppearanceSettings />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Super Admin routes */}
          <Route path="/superadmin" element={<SuperAdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <ProtectedRoute allowedRoles={["superadmin"]}>
                  <SuperAdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={["superadmin"]}>
                  <AppearanceSettings />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Fallback */}
          <Route
            path="*"
            element={<h2 style={{ padding: "2rem" }}>404 - Page Not Found</h2>}
          />
        </Routes>
      </Router>
    </UserProvider>
  );
}

export default App;