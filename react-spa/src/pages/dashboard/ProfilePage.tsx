import { useState } from 'react'
import { useAuthStore } from '@/store/auth'
import api from '@/api/client'
import { roleColor } from '@/lib/utils'

export default function ProfilePage() {
  const { user, loadUser } = useAuthStore()
  const [name, setName]     = useState(user?.name ?? '')
  const [saved, setSaved]   = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await api.patch(`/api/users/${user?.id}`, { name })
    await loadUser()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    setLoading(false)
  }

  if (!user) return null

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-indigo-100 flex items-center justify-center">
            <span className="text-indigo-700 text-2xl font-bold">
              {(user.name ?? user.email).charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-lg">{user.name ?? '—'}</p>
            <p className="text-gray-500 text-sm">{user.email}</p>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium mt-1 ${roleColor(user.role)}`}>
              {user.role.toLowerCase()}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Display name</label>
            <input
              value={name} onChange={e => setName(e.target.value)} required
              className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Email address</label>
            <input value={user.email} disabled className="block w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500" />
          </div>
          <button
            type="submit" disabled={loading}
            className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {saved ? 'Saved ✓' : loading ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </div>
    </div>
  )
}
