import { useEffect, useState, useCallback, FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  deactivateClient,
  deactivateClientUser,
  getClient,
  getClientApprovalSummary,
  getClientProjects,
  getClientUsers,
  inviteClientUser,
  resendClientInvitation,
  updateClient,
  updateClientUserRole,
  type ClientApprovalSummary,
  type ClientItem,
  type ClientUserMember,
} from '@/api/clients'
import { useAuthStore } from '@/store/auth'
import { ArrowLeft, Building2, Edit3, Archive } from 'lucide-react'

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const canManage = user?.role === 'ADMIN'

  const [client, setClient] = useState<ClientItem | null>(null)
  const [summary, setSummary] = useState<ClientApprovalSummary | null>(null)
  const [users, setUsers] = useState<ClientUserMember[]>([])
  const [projects, setProjects] = useState<Array<{
    id: number
    name: string
    status: string
    designs_count?: number
    designer?: { id: number; name: string; email: string }
  }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [companyEmail, setCompanyEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [saving, setSaving] = useState(false)

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'OWNER' | 'REVIEWER' | 'VIEWER'>('REVIEWER')
  const [userFeedback, setUserFeedback] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [clientRes, summaryRes, projectsRes] = await Promise.all([
        getClient(id),
        getClientApprovalSummary(id),
        getClientProjects(id),
      ])
      const c = clientRes.data.data
      setClient(c)
      setName(c.name)
      setCompanyEmail(c.company_email ?? '')
      setPhone(c.phone ?? '')
      setWebsite(c.website ?? '')
      setSummary(summaryRes.data.data)
      setProjects(projectsRes.data.data ?? [])

      if (canManage) {
        try {
          const usersRes = await getClientUsers(id)
          setUsers(usersRes.data.data ?? [])
        } catch {
          setUsers([])
        }
      }
    } catch {
      setError('Failed to load client details.')
    } finally {
      setLoading(false)
    }
  }, [id, canManage])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    setError(null)
    try {
      const { data } = await updateClient(id, {
        name: name.trim(),
        company_email: companyEmail.trim() || null,
        phone: phone.trim() || null,
        website: website.trim() || null,
      })
      setClient(data.data)
      setEditing(false)
    } catch {
      setError('Failed to update client.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async () => {
    if (!id) return
    setSaving(true)
    try {
      const { data } = await deactivateClient(id)
      setClient(data.data)
    } catch {
      setError('Failed to deactivate client.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500" role="status">Loading client...</div>
  }

  if (error || !client) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700" role="alert">
        {error ?? 'Client not found.'}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link to="/clients" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4" /> Back to clients
          </Link>
          <div className="flex items-center gap-3">
            <Building2 className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-semibold text-slate-900">{client.name}</h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
              {client.status}
            </span>
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="w-4 h-4" /> {editing ? 'Cancel Edit' : 'Edit'}
            </button>
            {client.status !== 'ARCHIVED' && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDeactivate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Archive className="w-4 h-4" /> Deactivate
              </button>
            )}
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-medium text-slate-900">Edit Client Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="edit-name" className="block text-sm font-medium text-slate-700">Name</label>
              <input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="edit-email" className="block text-sm font-medium text-slate-700">Company Email</label>
              <input id="edit-email" type="email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="edit-phone" className="block text-sm font-medium text-slate-700">Phone</label>
              <input id="edit-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="edit-website" className="block text-sm font-medium text-slate-700">Website</label>
              <input id="edit-website" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Pending Approvals</div>
            <div className="mt-1 text-2xl font-semibold text-amber-600">{summary?.pending ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Approved</div>
            <div className="mt-1 text-2xl font-semibold text-emerald-600">{summary?.approved ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Revision Requested</div>
            <div className="mt-1 text-2xl font-semibold text-indigo-600">{summary?.revision_requested ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Total Projects</div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{summary?.total_projects ?? 0}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-slate-900">Project History</h2>
          {projects.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No projects assigned to this client yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200 text-sm">
              {projects.map((p) => (
                <li key={p.id} className="py-3 flex items-center justify-between">
                  <div>
                    <Link to={`/projects/${p.id}`} className="font-medium text-indigo-600 hover:underline">
                      {p.name}
                    </Link>
                    <div className="text-xs text-slate-500">
                      PM / Designer: {p.designer?.name ?? 'Unassigned'}
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {p.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Client Users</h2>
          {userFeedback && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-800" role="status">
              {userFeedback}
            </div>
          )}
          {canManage && (
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                if (!id || !inviteEmail.trim()) return
                setUserFeedback(null)
                try {
                  await inviteClientUser(id, { email: inviteEmail.trim(), role: inviteRole })
                  setInviteEmail('')
                  setUserFeedback('Invitation sent.')
                } catch {
                  setError('Failed to send invitation.')
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                aria-label="Invite user email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@client.com"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <select
                aria-label="Invite user role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'OWNER' | 'REVIEWER' | 'VIEWER')}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="OWNER">OWNER</option>
                <option value="REVIEWER">REVIEWER</option>
                <option value="VIEWER">VIEWER</option>
              </select>
              <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">
                Invite
              </button>
            </form>
          )}
          {users.length === 0 ? (
            <p className="text-sm text-slate-500">No client users listed.</p>
          ) : (
            <ul className="divide-y divide-slate-200 text-sm">
              {users.map((m) => (
                <li key={m.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="font-medium text-slate-900">{m.user?.name ?? 'Invited User'}</div>
                    <div className="text-xs text-slate-500">{m.user?.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage && m.user ? (
                      <>
                        <select
                          aria-label={`Role for ${m.user.email}`}
                          value={m.role}
                          onChange={async (e) => {
                            if (!id) return
                            const newRole = e.target.value as 'OWNER' | 'REVIEWER' | 'VIEWER'
                            await updateClientUserRole(id, m.user_id, newRole)
                            setUserFeedback(`Updated role for ${m.user?.email}.`)
                            loadData()
                          }}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
                        >
                          <option value="OWNER">OWNER</option>
                          <option value="REVIEWER">REVIEWER</option>
                          <option value="VIEWER">VIEWER</option>
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!id || !m.user?.email) return
                            await resendClientInvitation(id, m.user.email)
                            setUserFeedback(`Resent invitation to ${m.user.email}.`)
                          }}
                          className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          Resend
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!id) return
                            if (!window.confirm(`Deactivate ${m.user?.email}?`)) return
                            await deactivateClientUser(id, m.user_id)
                            setUserFeedback(`Deactivated ${m.user?.email}.`)
                            loadData()
                          }}
                          className="rounded border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                        >
                          Deactivate
                        </button>
                      </>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {m.role}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
