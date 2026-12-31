import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProjects, createProject } from '@/api/projects'
import { useAuthStore } from '@/store/auth'
import type { Project } from '@/types'
import { formatDate, statusColor, statusLabel } from '@/lib/utils'
import { Plus, FolderKanban } from 'lucide-react'

export default function ProjectsPage() {
  const { user } = useAuthStore()
  const [projects, setProjects] = useState<Project[]>([])
  const [modal, setModal]       = useState(false)
  const [form, setForm]         = useState({ name: '', description: '', clientEmails: '' })
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    getProjects().then(r => setProjects(r.data)).catch(() => {})
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    const emails = form.clientEmails.split(',').map(s => s.trim()).filter(Boolean)
    const { data } = await createProject({ name: form.name, description: form.description || undefined, client_emails: emails.length ? emails : undefined })
    setProjects(p => [data, ...p])
    setModal(false)
    setForm({ name: '', description: '', clientEmails: '' })
    setCreating(false)
  }

  const canCreate = user?.role !== 'CLIENT'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-500 mt-1">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {canCreate && (
          <button onClick={() => setModal(true)} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700">
            <Plus className="h-4 w-4" /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-16">
          <FolderKanban className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No projects yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(p => (
            <Link key={p.id} to={`/projects/${p.id}`} className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{p.name}</h3>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(p.status)}`}>{statusLabel(p.status)}</span>
              </div>
              {p.description && <p className="text-sm text-gray-500 line-clamp-2">{p.description}</p>}
              <div className="flex items-center justify-between text-sm text-gray-400 mt-auto pt-3 border-t border-gray-100">
                <span>{p.designs_count ?? 0} designs</span>
                <span>{formatDate(p.created_at)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40" onClick={() => setModal(false)} />
            <div className="relative w-full max-w-md bg-white rounded-lg shadow-xl p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Create Project</h2>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">Project name *</label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none min-h-[80px]" />
                </div>
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">Client emails (comma-separated)</label>
                  <input value={form.clientEmails} onChange={e => setForm({ ...form, clientEmails: e.target.value })}
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                  <button type="submit" disabled={creating} className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                    {creating ? 'Creating…' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
