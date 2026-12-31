import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/client'
import { useAuthStore } from '@/store/auth'
import type { DashboardStats, Design } from '@/types'
import { formatDate, statusColor, statusLabel } from '@/lib/utils'
import { FolderKanban, Image, Clock, CheckCircle } from 'lucide-react'

export default function DashboardPage() {
  const { user } = useAuthStore()
  const [stats, setStats]   = useState<DashboardStats | null>(null)
  const [recent, setRecent] = useState<Design[]>([])

  useEffect(() => {
    api.get<DashboardStats>('/api/dashboard/stats').then(r => setStats(r.data)).catch(() => {})
    api.get<{ data: Design[] }>('/api/projects').then(r => {
      // Pull designs from projects
      const designs: Design[] = []
      if (Array.isArray(r.data)) {
        (r.data as unknown as { designs?: Design[] }[]).forEach(p => {
          if (p.designs) designs.push(...p.designs)
        })
      }
      setRecent(designs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5))
    }).catch(() => {})
  }, [])

  const cards = [
    { label: 'Projects',       value: stats?.total_projects ?? '—',  icon: FolderKanban, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Designs',  value: stats?.total_designs ?? '—',   icon: Image,         color: 'text-blue-600 bg-blue-50' },
    { label: 'Pending Review', value: stats?.pending_designs ?? '—', icon: Clock,         color: 'text-yellow-600 bg-yellow-50' },
    { label: user?.role === 'ADMIN' ? 'Total Users' : 'Approved',
      value: user?.role === 'ADMIN' ? (stats?.total_users ?? '—') : (stats?.approved_designs ?? '—'),
      icon: CheckCircle, color: 'text-green-600 bg-green-50' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name ?? user?.email} 👋</h1>
        <p className="text-gray-500 mt-1">Here's what's happening with your projects.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.label} className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 flex items-center gap-4">
            <div className={`p-3 rounded-lg ${c.color}`}><c.icon className="h-6 w-6" /></div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{String(c.value)}</p>
              <p className="text-sm text-gray-500">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Recent Designs</h2>
          <Link to="/projects" className="text-sm text-indigo-600 hover:underline">View all</Link>
        </div>
        <div className="divide-y divide-gray-100">
          {recent.length === 0 ? (
            <p className="px-6 py-8 text-center text-gray-500">No designs yet.</p>
          ) : recent.map(d => (
            <Link key={d.id} to={`/designs/${d.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
              <div>
                <p className="font-medium text-gray-900">{d.title}</p>
                <p className="text-sm text-gray-500">{formatDate(d.created_at)}</p>
              </div>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(d.status)}`}>
                {statusLabel(d.status)}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
