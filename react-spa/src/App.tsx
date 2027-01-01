import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import LoginPage      from '@/pages/auth/LoginPage'
import RegisterPage   from '@/pages/auth/RegisterPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import AcceptInvitationPage from '@/pages/auth/AcceptInvitationPage'
import DashboardPage  from '@/pages/dashboard/DashboardPage'
import ProjectsPage   from '@/pages/projects/ProjectsPage'
import CreateProjectPage from '@/pages/projects/CreateProjectPage'
import ClientsPage    from '@/pages/clients/ClientsPage'
import CreateClientPage from '@/pages/clients/CreateClientPage'
import ClientDetailPage from '@/pages/clients/ClientDetailPage'
import ProjectDetail  from '@/pages/projects/ProjectDetail'
import DesignDetail   from '@/pages/designs/DesignDetail'
import DesignUploadPage from '@/pages/designs/DesignUploadPage'
import ReviewQueuePage from '@/pages/approvals/ReviewQueuePage'
import NotificationsPage from '@/pages/dashboard/NotificationsPage'
import ProfilePage    from '@/pages/dashboard/ProfilePage'
import UsersPage      from '@/pages/dashboard/UsersPage'
import DashboardLayout from '@/components/layout/DashboardLayout'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, token, loading } = useAuthStore()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50" role="status" aria-label="Loading session">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    )
  }
  if (!token && !user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  if (user && user.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}

export default function App() {
  const { loadUser, token } = useAuthStore()

  useEffect(() => {
    if (token) loadUser()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Routes>
      <Route path="/login"             element={<LoginPage />} />
      <Route path="/register"          element={<RegisterPage />} />
      <Route path="/forgot-password"   element={<ForgotPasswordPage />} />
      <Route path="/reset-password"    element={<ResetPasswordPage />} />
      <Route path="/accept-invitation" element={<AcceptInvitationPage />} />

      <Route path="/" element={<RequireAuth><DashboardLayout /></RequireAuth>}>
        <Route index                         element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"              element={<DashboardPage />} />
        <Route path="clients"                element={<ClientsPage />} />
        <Route path="clients/new"            element={<CreateClientPage />} />
        <Route path="clients/:id"            element={<ClientDetailPage />} />
        <Route path="projects"               element={<ProjectsPage />} />
        <Route path="projects/new"           element={<CreateProjectPage />} />
        <Route path="projects/:id"           element={<ProjectDetail />} />
        <Route path="designs/upload"         element={<DesignUploadPage />} />
        <Route path="designs/:id"            element={<DesignDetail />} />
        <Route path="approvals"              element={<ReviewQueuePage />} />
        <Route path="notifications"          element={<NotificationsPage />} />
        <Route path="profile"                element={<ProfilePage />} />
        <Route path="users"                  element={<RequireAdmin><UsersPage /></RequireAdmin>} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
