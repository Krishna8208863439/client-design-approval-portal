import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import LoginPage      from '@/pages/auth/LoginPage'
import RegisterPage   from '@/pages/auth/RegisterPage'
import DashboardPage  from '@/pages/dashboard/DashboardPage'
import ProjectsPage   from '@/pages/projects/ProjectsPage'
import ProjectDetail  from '@/pages/projects/ProjectDetail'
import DesignDetail   from '@/pages/designs/DesignDetail'
import NotificationsPage from '@/pages/dashboard/NotificationsPage'
import ProfilePage    from '@/pages/dashboard/ProfilePage'
import UsersPage      from '@/pages/dashboard/UsersPage'
import DashboardLayout from '@/components/layout/DashboardLayout'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuthStore()
  if (!token && !user) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const { loadUser, token } = useAuthStore()

  useEffect(() => {
    if (token) loadUser()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Routes>
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/" element={<RequireAuth><DashboardLayout /></RequireAuth>}>
        <Route index                         element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"              element={<DashboardPage />} />
        <Route path="projects"               element={<ProjectsPage />} />
        <Route path="projects/:id"           element={<ProjectDetail />} />
        <Route path="designs/:id"            element={<DesignDetail />} />
        <Route path="notifications"          element={<NotificationsPage />} />
        <Route path="profile"                element={<ProfilePage />} />
        <Route path="users"                  element={<UsersPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
