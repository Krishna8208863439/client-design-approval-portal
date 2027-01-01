import { useEffect, useState, FormEvent, DragEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listProjects, type ProjectItem } from '@/api/projects'
import { bulkUploadDesigns, uploadDesign } from '@/api/designs'
import { ArrowLeft, UploadCloud, FileText } from 'lucide-react'

export default function DesignUploadPage() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState<ProjectItem[]>([])
  const [projectId, setProjectId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [progress, setProgress] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultMsg, setResultMsg] = useState<string | null>(null)

  useEffect(() => {
    listProjects({ per_page: 100 })
      .then((res) => setProjects(res.data.data ?? []))
      .catch(() => setProjects([]))
  }, [])

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const dropped = Array.from(e.dataTransfer.files)
    if (dropped.length > 0) setFiles(dropped)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setResultMsg(null)

    if (!projectId) {
      setError('Please select a project.')
      return
    }
    if (files.length === 0) {
      setError('Please select at least one file.')
      return
    }

    setLoading(true)
    setProgress(0)
    try {
      if (files.length === 1) {
        const fd = new FormData()
        fd.append('project_id', projectId)
        fd.append('title', title.trim() || files[0].name)
        if (description.trim()) fd.append('description', description.trim())
        fd.append('file', files[0])

        const { data } = await uploadDesign(fd, setProgress)
        navigate(`/designs/${data.data.id}`)
      } else {
        const fd = new FormData()
        fd.append('project_id', projectId)
        files.forEach((f) => fd.append('files[]', f))

        const { data } = await bulkUploadDesigns(fd, setProgress)
        const uploadedCount = data.data.uploaded.length
        const failedCount = data.data.failed.length
        setResultMsg(`Uploaded ${uploadedCount} file(s).${failedCount > 0 ? ` ${failedCount} failed.` : ''}`)
      }
    } catch {
      setError('Upload failed. Please verify file types (PNG, JPG, WEBP, PDF) and size limits.')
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
        <h1 className="text-2xl font-semibold text-slate-900">Upload Design Assets</h1>
        <p className="mt-1 text-sm text-slate-600">Upload single or multiple design files (PNG, JPG, WEBP, PDF up to 25 MB).</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">{error}</div>}
          {resultMsg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800" role="status">{resultMsg}</div>}

          <div>
            <label htmlFor="upload-project" className="block text-sm font-medium text-slate-700">Project *</label>
            <select id="upload-project" required value={projectId} onChange={(e) => setProjectId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="">Select project...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          {files.length <= 1 && (
            <>
              <div>
                <label htmlFor="upload-title" className="block text-sm font-medium text-slate-700">Design Title</label>
                <input id="upload-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Homepage Hero v1" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="upload-desc" className="block text-sm font-medium text-slate-700">Description</label>
                <textarea id="upload-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </>
          )}

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-indigo-400"
          >
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm text-slate-600">Drag and drop files here, or</p>
            <label className="mt-2 inline-block cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200">
              Browse files
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                className="sr-only"
              />
            </label>
            {files.length > 0 && (
              <ul className="mt-4 space-y-1 text-left text-xs text-slate-600">
                {files.map((f, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{f.name} ({Math.round(f.size / 1024)} KB)</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {loading && (
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="bg-indigo-600 h-2 transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}

          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
              {loading ? `Uploading (${progress}%)...` : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
