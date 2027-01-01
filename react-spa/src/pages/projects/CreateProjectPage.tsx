import { useEffect, useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listClients, type ClientItem } from '@/api/clients'
import { createProject } from '@/api/projects'
import { ArrowLeft } from 'lucide-react'

export default function CreateProjectPage() {
  const navigate = useNavigate()
  const [clients, setClients] = useState<ClientItem[]>([])
  const [name, setName] = useState('')
  const [clientId, setClientId] = useState('')
  const [category, setCategory] = useState('')
  const [priority, setPriority] = useState('MEDIUM')
  const [status, setStatus] = useState('ACTIVE')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listClients({ per_page: 100 })
      .then((res) => setClients(res.data.data ?? []))
      .catch(() => setClients([]))
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (name.trim().length < 2) {
      setError('Project name must be at least 2 characters.')
      return
    }
    if (!clientId) {
      setError('Please select a client.')
      return
    }
    if (startDate && dueDate && dueDate < startDate) {
      setError('Due date must be on or after the start date.')
      return
    }

    setLoading(true)
    try {
      const { data } = await createProject({
        name: name.trim(),
        client_id: Number(clientId),
        category: category.trim() || undefined,
        priority,
        status,
        start_date: startDate || undefined,
        due_date: dueDate || undefined,
        description: description.trim() || undefined,
      })
      navigate(`/projects/${data.data.id}`)
    } catch {
      setError('Failed to create project.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to projects
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-slate-900">Create Project</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-name" className="block text-sm font-medium text-slate-700">Project Name *</label>
              <input id="proj-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="proj-client" className="block text-sm font-medium text-slate-700">Client *</label>
              <select id="proj-client" required value={clientId} onChange={(e) => setClientId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="">Select client...</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="proj-category" className="block text-sm font-medium text-slate-700">Category</label>
              <input id="proj-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Branding" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="proj-priority" className="block text-sm font-medium text-slate-700">Priority</label>
              <select id="proj-priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
            </div>
            <div>
              <label htmlFor="proj-status" className="block text-sm font-medium text-slate-700">Status</label>
              <select id="proj-status" value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="ACTIVE">ACTIVE</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-start" className="block text-sm font-medium text-slate-700">Start Date</label>
              <input id="proj-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="proj-due" className="block text-sm font-medium text-slate-700">Due Date</label>
              <input id="proj-due" type="date" min={startDate || undefined} value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label htmlFor="proj-desc" className="block text-sm font-medium text-slate-700">Description</label>
            <textarea id="proj-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-3">
            <Link to="/projects" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Cancel</Link>
            <button type="submit" disabled={loading} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
