import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import { useAuthStore } from '@/store/auth'
import { useSocket } from '@/hooks/useSocket'
import type { PortalNotification } from '@/types'

export default function DashboardLayout() {
  const { token, user } = useAuthStore()
  const [unread, setUnread] = useState(0)

  useSocket(token, (_n: PortalNotification) => {
    setUnread((c) => c + 1)
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} unread={unread} onClearUnread={() => setUnread(0)} />
      <div className="flex">
        <Sidebar role={user?.role ?? 'CLIENT'} />
        <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
