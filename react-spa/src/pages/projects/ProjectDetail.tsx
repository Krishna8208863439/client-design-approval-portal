import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProject, addClient, removeClient } from '@/api/projects'
import { uploadDesign } from '@/api/designs'
import { useAuthStore } from '@/store/auth'
import type { Project, Design } from '@/types'
import { formatDate, statusColor, statusLabel } from '@/lib/utils'
import { ChevronLeft, Upload, Users, Trash2, Plus } from 'lucide-react'

export default function ProjectDetail() {
  const { id }      = useParams<{ id: string }>()
  const { user }    = useAuthStore()
  const [project, setProject]       = useState<Project | null>(null)
  const [uploadModal, setUploadModal] = useState(false)
  const [clientModal, setClientModal] = useState(false)
  const [clientEmail, setClientEmail] = useState('')
  const [uploadForm, setUploadForm]   = useState({ title: '', description: '' })
  const [file, setFile]               = useState<File | null>(null)
  const [uploading, setUploading]     = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (id) getProject(Number(id)).then(r => setProject(r.data)).catch(() => {})
  }, [id])

  if (!project) return <div className="text-center py-16 text-gray-400">Loading…</div>

  const canManage = user?.role === 'ADMIN' || project.designer.id === user?.id
  const designs   = project.designs ?? []

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('title', uploadForm.title)
    fd.append('project_id', String(project.id))
    fd.append('file', file)
    if (uploadForm.description) fd.append('description', uploadForm.description)
    const { data } = await uploadDesign(fd)
    setProject(p => p ? { ...p, designs: [data, ...(p.designs ?? [])] } : p)
    setUploadModal(false)
    setUploadForm({ title: '', description: '' })
    setFile(null)
    setUploading(false)
  }

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault()
    await addClient(project.id, clientEmail)
    const fresh = await getProject(project.id)
    setProject(fresh.data)
    setClientEmail('')
  }

  const handleRemoveClient = async (userId: number) => {
    await removeClient(project.id, userId)
    setProject(p => p ? { ...p, clients: p.clients.filter(c => c.id !== userId) } : p)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to="/projects" className="hover:text-gray-900 flex items-center gap-1"><ChevronLeft className="h-4 w-4" /> Projects</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{project.name}</span>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
          {project.description && <p className="text-gray-500 mt-1">{project.description}</p>}
          <p className="text-sm text-gray-400 mt-1">Created {formatDate(project.created_at)}</p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <button onClick={() => setClientModal(true)} className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50">
              <Users className="h-4 w-4" /> Clients
            </button>
            <button onClick={() => setUploadModal(true)} className="flex items-center gap-2 bg-indigo-600 text-white px-3 py-1.5 rounded-md text-sm font-medium hover:bg-indigo-700">
              <Upload className="h-4 w-4" /> Upload Design
            </button>
          </div>
        )}
      </div>

      <h2 className="text-lg font-semibold text-gray-900">Designs ({designs.length})</h2>
      {designs.length === 0 ? (
        <p className="text-gray-400 text-center py-8">No designs uploaded yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {designs.map((d: Design) => (
            <Link key={d.id} to={`/designs/${d.id}`} className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md p-5 transition-shadow">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-medium text-gray-900">{d.title}</h3>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(d.status)}`}>{statusLabel(d.status)}</span>
              </div>
              <p className="text-xs text-gray-400">v{d.version} · {formatDate(d.created_at)}</p>
            </Link>
          ))}
        </div>
      )}

      {/* Upload modal */}
      {uploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setUploadModal(false)} />
          <div className="relative w-full max-w-md bg-white rounded-lg shadow-xl p-6">
            <h2 className="text-lg font-semibold mb-4">Upload Design</h2>
            <form onSubmit={handleUpload} className="space-y-4">
              <input required placeholder="Title *" value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none" />
              <textarea placeholder="Description" value={uploadForm.description} onChange={e => setUploadForm({ ...uploadForm, description: e.target.value })}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none min-h-[80px]" />
              <div className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-gray-400" onClick={() => fileRef.current?.click()}>
                {file ? <p className="font-medium text-gray-900">{file.name}</p> : <p className="text-gray-500">Click to select file</p>}
                <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setUploadModal(false)} className="flex-1 border border-gray-300 rounded-md py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={!file || uploading} className="flex-1 bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                  {uploading ? 'Uploading…' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clients modal */}
      {clientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setClientModal(false)} />
          <div className="relative w-full max-w-md bg-white rounded-lg shadow-xl p-6">
            <h2 className="text-lg font-semibold mb-4">Manage Clients</h2>
            <form onSubmit={handleAddClient} className="flex gap-2 mb-4">
              <input type="email" required value={clientEmail} onChange={e => setClientEmail(e.target.value)} placeholder="client@example.com"
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none" />
              <button type="submit" className="flex items-center gap-1 bg-indigo-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-indigo-700">
                <Plus className="h-4 w-4" /> Add
              </button>
            </form>
            <div className="space-y-2">
              {project.clients.map(c => (
                <div key={c.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{c.name ?? c.email}</p>
                    <p className="text-xs text-gray-500">{c.email}</p>
                  </div>
                  <button onClick={() => handleRemoveClient(c.id)} className="text-red-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
