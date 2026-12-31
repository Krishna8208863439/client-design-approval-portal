import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getNotifications, markAllRead } from '@/api/notifications'
import type { PortalNotification } from '@/types'
import { formatDateTime } from '@/lib/utils'
import { Bell, CheckCheck } from 'lucide-react'

export default function NotificationsPage() {
  const [items, setItems]   = useState<PortalNotification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getNotifications().then(r => setItems(r.data)).finally(() => setLoading(false))
  }, [])

  const handleMarkAll = async () => {
    await markAllRead()
    setItems(prev => prev.map(n => ({ ...n, read: true })))
  }

  const unread = items.filter(n => !n.read).length

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          {unread > 0 && <p className="text-gray-500 mt-1">{unread} unread</p>}
        </div>
        {unread > 0 && (
          <button onClick={handleMarkAll} className="flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50">
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-center text-gray-400 py-16">Loading…</p>
      ) : items.length === 0 ? (
        <div className="text-center py-16">
          <Bell className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No notifications yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
          {items.map(n => {
            const inner = (
              <div className={`flex items-start gap-4 px-6 py-4 ${!n.read ? 'bg-indigo-50/40' : ''}`}>
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${!n.read ? 'bg-indigo-500' : 'bg-transparent'}`} />
                <div className="flex-1">
                  <p className="font-medium text-sm text-gray-900">{n.title}</p>
                  <p className="text-sm text-gray-600">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDateTime(n.created_at)}</p>
                </div>
              </div>
            )
            return n.link ? (
              <Link key={n.id} to={n.link} className="block hover:bg-gray-50">{inner}</Link>
            ) : (
              <div key={n.id}>{inner}</div>
            )
          })}
        </div>
      )}
    </div>
  )
}
