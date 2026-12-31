import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getDesign, updateStatus, postComment, uploadRevision } from '@/api/designs'
import { useAuthStore } from '@/store/auth'
import type { Design, Comment, DesignStatus } from '@/types'
import { formatDateTime, statusColor, statusLabel } from '@/lib/utils'
import { ChevronLeft, FileText, ExternalLink, CheckCircle, XCircle, RotateCcw, Send, RefreshCw, Upload } from 'lucide-react'

export default function DesignDetail() {
  const { id }   = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const [design, setDesign]       = useState<Design | null>(null)
  const [comment, setComment]     = useState('')
  const [posting, setPosting]     = useState(false)
  const [approving, setApproving] = useState<string | null>(null)
  const [revModal, setRevModal]   = useState(false)
  const [revFile, setRevFile]     = useState<File | null>(null)
  const [revNote, setRevNote]     = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (id) getDesign(Number(id)).then(r => setDesign(r.data)).catch(() => {})
  }, [id])

  if (!design) return <div className="text-center py-16 text-gray-400">Loading…</div>

  const project    = design.project
  const isClient   = project?.clients?.some(c => c.id === user?.id) ?? false
  const isDesigner = project?.designer?.id === user?.id
  const isAdmin    = user?.role === 'ADMIN'
  const isImage    = design.file_type.startsWith('image/')

  const handleStatus = async (status: DesignStatus) => {
    setApproving(status)
    const { data } = await updateStatus(design.id, status)
    setDesign(d => d ? { ...d, status: data.status } : d)
    setApproving(null)
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return
    setPosting(true)
    const { data } = await postComment(design.id, comment)
    setDesign(d => d ? { ...d, comments: [...(d.comments ?? []), data] } : d)
    setComment('')
    setPosting(false)
  }

  const handleRevision = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!revFile) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', revFile)
    if (revNote) fd.append('note', revNote)
    const { data } = await uploadRevision(design.id, fd)
    setDesign(data)
    setRevModal(false)
    setRevFile(null)
    setRevNote('')
    setUploading(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link to={`/projects/${design.project_id}`} className="hover:text-gray-900 flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" /> {project?.name}
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{design.title}</span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* File preview */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h1 className="text-xl font-bold text-gray-900">{design.title}</h1>
                {design.description && <p className="text-gray-500 mt-1">{design.description}</p>}
              </div>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium flex-shrink-0 ${statusColor(design.status)}`}>
                {statusLabel(design.status)}
              </span>
            </div>

            {isImage ? (
              <img src={design.file_url} alt={design.title}
                className="w-full rounded-lg border border-gray-200 max-h-[600px] object-contain bg-gray-50" />
            ) : (
              <div className="border border-gray-200 rounded-lg p-8 text-center bg-gray-50">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <a href={design.file_url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-indigo-600 hover:underline">
                  Open file <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}
            <p className="text-xs text-gray-400 mt-3">Version {design.version} · {formatDateTime(design.created_at)}</p>
          </div>

          {/* Comments */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Comments ({design.comments?.length ?? 0})</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {(design.comments ?? []).length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-gray-400">No comments yet. Be the first to leave feedback.</p>
              ) : (design.comments as Comment[]).map(c => (
                <div key={c.id} className="px-6 py-4 flex items-start gap-3">
                  <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-indigo-700 text-sm font-medium">
                      {(c.author.name ?? c.author.email).charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{c.author.name ?? c.author.email}</p>
                    <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{c.content}</p>
                    <p className="text-xs text-gray-400 mt-1">{formatDateTime(c.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-6 py-4 border-t border-gray-200">
              <form onSubmit={handleComment} className="space-y-3">
                <textarea value={comment} onChange={e => setComment(e.target.value)}
                  placeholder="Leave a comment or feedback…" rows={3}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none resize-y" />
                <div className="flex justify-end">
                  <button type="submit" disabled={!comment.trim() || posting}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                    <Send className="h-4 w-4" /> Post Comment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Approval actions — clients only */}
          {(isClient || isAdmin) && design.status !== 'APPROVED' && (
            <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-3">
              <h3 className="font-semibold text-gray-900">Your Decision</h3>
              <p className="text-sm text-gray-500">Review the design and choose an action.</p>
              <div className="flex flex-col gap-2">
                <button onClick={() => handleStatus('APPROVED')} disabled={!!approving}
                  className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2 rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50">
                  <CheckCircle className="h-4 w-4" /> {approving === 'APPROVED' ? 'Approving…' : 'Approve'}
                </button>
                <button onClick={() => handleStatus('REVISION_REQUESTED')} disabled={!!approving}
                  className="w-full flex items-center justify-center gap-2 border border-yellow-300 text-yellow-700 py-2 rounded-md text-sm font-medium hover:bg-yellow-50 disabled:opacity-50">
                  <RotateCcw className="h-4 w-4" /> {approving === 'REVISION_REQUESTED' ? 'Sending…' : 'Request Revision'}
                </button>
                <button onClick={() => handleStatus('REJECTED')} disabled={!!approving}
                  className="w-full flex items-center justify-center gap-2 bg-red-600 text-white py-2 rounded-md text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                  <XCircle className="h-4 w-4" /> {approving === 'REJECTED' ? 'Rejecting…' : 'Reject'}
                </button>
              </div>
            </div>
          )}

          {/* Revision upload — designers only */}
          {(isDesigner || isAdmin) && (
            <div className="bg-white rounded-lg border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-1">Upload Revision</h3>
              <p className="text-sm text-gray-500 mb-3">Replace with an updated version. Current file is archived.</p>
              <button onClick={() => setRevModal(true)}
                className="w-full flex items-center justify-center gap-2 border border-indigo-600 text-indigo-600 py-2 rounded-md text-sm font-medium hover:bg-indigo-50">
                <RefreshCw className="h-4 w-4" /> Upload New Version
              </button>
            </div>
          )}

          {/* Details */}
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Details</h3>
            <dl className="space-y-2 text-sm">
              {([
                ['Project',   project?.name],
                ['Designer',  project?.designer?.name ?? project?.designer?.email],
                ['Version',   String(design.version)],
                ['Comments',  String(design.comments?.length ?? 0)],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-gray-500">{k}</dt>
                  <dd className="text-gray-900 font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Version history */}
          {(design.revisions?.length ?? 0) > 0 && (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-5 py-3 border-b border-gray-200">
                <h3 className="text-sm font-semibold text-gray-900">Version History</h3>
              </div>
              {design.revisions!.map(r => (
                <div key={r.id} className="px-5 py-3 flex items-center justify-between border-b border-gray-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Version {r.version}</p>
                    {r.note && <p className="text-xs text-gray-500">{r.note}</p>}
                  </div>
                  <a href={r.file_url} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Revision modal */}
      {revModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setRevModal(false)} />
          <div className="relative w-full max-w-md bg-white rounded-lg shadow-xl p-6">
            <h2 className="text-lg font-semibold mb-4">Upload Revision</h2>
            <form onSubmit={handleRevision} className="space-y-4">
              <div className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-gray-400 transition-colors"
                onClick={() => fileRef.current?.click()}>
                <Upload className="h-7 w-7 text-gray-400 mx-auto mb-2" />
                {revFile ? <p className="font-medium text-gray-900">{revFile.name}</p> : <p className="text-gray-500">Click to select file</p>}
                <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden"
                  onChange={e => setRevFile(e.target.files?.[0] ?? null)} />
              </div>
              <textarea value={revNote} onChange={e => setRevNote(e.target.value)}
                placeholder="Revision note (optional)"
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none min-h-[80px]" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setRevModal(false)} className="flex-1 border border-gray-300 rounded-md py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={!revFile || uploading}
                  className="flex-1 bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                  {uploading ? 'Uploading…' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
