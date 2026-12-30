import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import DashboardLayout from '../components/layout/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';

import StudentDashboard from '../pages/student/StudentDashboard';
import CoursesPage from '../pages/student/CoursesPage';
import LecturePlayerPage from '../pages/student/LecturePlayerPage';
import NotesPage from '../pages/student/NotesPage';
import GoalsPage from '../pages/student/GoalsPage';
import DoubtsPage from '../pages/student/DoubtsPage';
import ProfilePage from '../pages/student/ProfilePage';

import TutorDashboard from '../pages/tutor/TutorDashboard';
import TutorDoubtsPage from '../pages/tutor/TutorDoubtsPage';
import TutorSessionsPage from '../pages/tutor/TutorSessionsPage';

import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminManagePage from '../pages/admin/AdminManagePage';

import ChatPage from '../pages/shared/ChatPage';
import CommunityPage from '../pages/community/CommunityPage';
import ExamsPage from '../pages/exams/ExamsPage';
import TakeExamPage from '../pages/exams/TakeExamPage';
import CompetePage from '../pages/compete/CompetePage';
import LiveClassPage from '../pages/live/LiveClassPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Student Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="courses" element={<CoursesPage />} />
        <Route path="lecture/:lectureId" element={<LecturePlayerPage />} />
        <Route path="notes" element={<NotesPage />} />
        <Route path="goals" element={<GoalsPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="doubts" element={<DoubtsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Tutor Routes */}
      <Route
        path="/tutor"
        element={
          <ProtectedRoute allowedRoles={['tutor']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<TutorDashboard />} />
        <Route path="students" element={<TutorDashboard />} />
        <Route path="doubts" element={<TutorDoubtsPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="sessions" element={<TutorSessionsPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminManagePage section="users" />} />
        <Route path="academics" element={<AdminManagePage section="academics" />} />
        <Route path="questions" element={<AdminManagePage section="questions" />} />
        <Route path="moderation" element={<AdminManagePage section="moderation" />} />
      </Route>

      {/* Shared Authenticated Modules */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['student', 'tutor', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/exams" element={<ExamsPage />} />
        <Route path="/exams/:id" element={<TakeExamPage />} />
        <Route path="/compete" element={<CompetePage />} />
        <Route path="/live" element={<LiveClassPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
