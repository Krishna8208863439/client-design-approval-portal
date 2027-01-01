import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getProject,
  getProjectFiles,
  getProjectProgressSummary,
  type ProjectFileItem,
  type ProjectItem,
  type ProjectProgressSummary,
} from '@/api/projects'
import { ArrowLeft, Calendar, FolderKanban } from 'lucide-react'

type Tab = 'overview' | 'team' | 'files' | 'progress'

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>()
  const [project, setProject] = useState<ProjectItem | null>(null)
  const [files, setFiles] = useState<ProjectFileItem[]>([])
  const [progress, setProgress] = useState<ProjectProgressSummary | null>(null)
  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [projRes, filesRes, progRes] = await Promise.all([
        getProject(id),
        getProjectFiles(id),
        getProjectProgressSummary(id),
      ])
      setProject(projRes.data.data)
      setFiles(filesRes.data.data ?? [])
      setProgress(progRes.data.data)
    } catch {
      setError('Failed to load project details.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500" role="status">Loading project...</div>
  }

  if (error || !project) {
    return <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700" role="alert">{error ?? 'Project not found.'}</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" /> Back to projects
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <FolderKanban className="w-6 h-6 text-indigo-600" />
          <h1 className="text-2xl font-semibold text-slate-900">{project.name}</h1>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">{project.status}</span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">{project.priority}</span>
        </div>
      </div>

      <div className="border-b border-slate-200 flex gap-6 text-sm font-medium">
        {(['overview', 'team', 'files', 'progress'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`pb-3 capitalize border-b-2 ${
              tab === t ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-500">Client</div>
              <div className="font-medium text-slate-900">{project.client?.name ?? '—'}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Category</div>
              <div className="font-medium text-slate-900">{project.category ?? '—'}</div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <div>
                <div className="text-xs text-slate-500">Timeline</div>
                <div className="font-medium text-slate-900">{project.start_date ?? '—'} → {project.due_date ?? '—'}</div>
              </div>
            </div>
          </div>
          {project.description && (
            <div>
              <div className="text-xs text-slate-500">Description</div>
              <p className="mt-1 text-slate-700">{project.description}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'team' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm">
          <h2 className="font-semibold text-slate-900">Project Team</h2>
          <p className="mt-2 text-slate-600">Lead Designer / PM: <span className="font-medium text-slate-900">{project.designer?.name ?? 'Unassigned'}</span></p>
        </div>
      )}

      {tab === 'files' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm">
          <h2 className="font-semibold text-slate-900">Project Files</h2>
          {files.length === 0 ? (
            <p className="mt-2 text-slate-500">No files uploaded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200">
              {files.map((f) => (
                <li key={f.id} className="py-2 flex justify-between">
                  <span className="font-medium text-slate-900">{f.original_name}</span>
                  <span className="text-xs text-slate-500">{f.mime_type}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'progress' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Total Designs</div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{progress?.total_designs ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Pending</div>
            <div className="mt-1 text-2xl font-semibold text-amber-600">{progress?.pending ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Approved</div>
            <div className="mt-1 text-2xl font-semibold text-emerald-600">{progress?.approved ?? 0}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Revisions</div>
            <div className="mt-1 text-2xl font-semibold text-indigo-600">{progress?.revision_requested ?? 0}</div>
          </div>
        </div>
      )}
    </div>
  )
}
