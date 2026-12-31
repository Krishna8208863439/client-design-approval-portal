import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, FolderKanban, Bell, User, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Role } from '@/types'

export default function Sidebar({ role }: { role: Role }) {
  const { pathname } = useLocation()

  const links = [
    { to: '/dashboard',      label: 'Dashboard',     icon: LayoutDashboard },
    { to: '/projects',       label: 'Projects',      icon: FolderKanban },
    ...(role === 'ADMIN' ? [{ to: '/users', label: 'Users', icon: Users }] : []),
    { to: '/notifications',  label: 'Notifications', icon: Bell },
    { to: '/profile',        label: 'Profile',       icon: User },
  ]

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-64px)]">
      <nav className="flex flex-col gap-1 p-4">
        {links.map(({ to, label, icon: Icon }) => {
          const active = pathname === to || (to !== '/dashboard' && pathname.startsWith(to))
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                active ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
