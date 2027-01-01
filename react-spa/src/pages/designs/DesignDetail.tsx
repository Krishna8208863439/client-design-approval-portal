import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getDesign, type DesignDetailItem } from '@/api/designs'
import {
  approveDesign,
  getApprovalHistory,
  rejectDesign,
  requestChanges,
  submitClient,
  submitInternal,
  type ApprovalHistoryItem,
} from '@/api/approvals'
import { useAuthStore } from '@/store/auth'
import { ArrowLeft, Layers, CheckCircle2, XCircle, RotateCcw, Send } from 'lucide-react'

export default function DesignDetail() {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const isClient = user?.role === 'CLIENT'
  const isDesignerOrAdmin = user?.role === 'ADMIN' || user?.role === 'DESIGNER'

  const [design, setDesign] = useState<DesignDetailItem | null>(null)
  const [history, setHistory] = useState<ApprovalHistoryItem[]>([])
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [designRes, historyRes] = await Promise.all([
        getDesign(id),
        getApprovalHistory(id),
      ])
      setDesign(designRes.data.data)
      setHistory(historyRes.data.data ?? [])
    } catch {
      setError('Failed to load design details.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadData()
  }, [loadData])

  const runAction = async (fn: () => Promise<unknown>, successText: string) => {
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      await fn()
      setReason('')
      setFeedback(successText)
      await loadData()
    } catch {
      setError('Action could not be completed for the current design status or role.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500" role="status">Loading design...</div>
  }

  if (!design) {
    return <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700" role="alert">{error ?? 'Design not found.'}</div>
  }

  return (
    <div className="space-y-6">
      <Link to={`/projects/${design.project_id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to project
      </Link>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700" role="alert">{error}</div>}
      {feedback && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800" role="status">{feedback}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Layers className="w-6 h-6 text-indigo-600" />
          <h1 className="text-2xl font-semibold text-slate-900">{design.title}</h1>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">{design.status}</span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">v{design.current_version_number}</span>
        </div>
        {design.design_code && <div className="text-xs text-slate-500">Code: {design.design_code}</div>}
        {design.description && <p className="text-sm text-slate-700">{design.description}</p>}
      </div>

      {isDesignerOrAdmin && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Submission Controls</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => runAction(() => submitInternal(design.id), 'Submitted for internal review.')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> Submit Internal Review
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (!window.confirm('Send this design to the client for approval?')) return
                runAction(() => submitClient(design.id), 'Submitted for client approval.')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> Send to Client
            </button>
          </div>
        </div>
      )}

      {(isClient || user?.role === 'ADMIN') && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Client Review Decision (v{design.current_version_number})</h2>
          <textarea
            aria-label="Review comment or reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Add approval notes or required reason for changes/rejection..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (!window.confirm(`Approve version v${design.current_version_number} of "${design.title}"?`)) return
                runAction(() => approveDesign(design.id, { comment: reason.trim() || undefined }), 'Design approved.')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" /> Approve
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (reason.trim().length < 3) {
                  setError('Please provide a reason for requesting changes.')
                  return
                }
                runAction(() => requestChanges(design.id, { comment: reason.trim() }), 'Changes requested.')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" /> Request Changes
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (reason.trim().length < 3) {
                  setError('Please provide a reason for rejection.')
                  return
                }
                runAction(() => rejectDesign(design.id, { comment: reason.trim() }), 'Design rejected.')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" /> Reject
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-base font-semibold text-slate-900">Approval History Timeline</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No approval transitions recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200 text-sm">
            {history.map((h) => (
              <li key={h.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <span className="font-medium text-slate-900">{h.actor?.name ?? 'System'}</span>{' '}
                  <span className="text-slate-600">moved</span>{' '}
                  <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">{h.from_status ?? 'NEW'}</span>{' '}
                  → <span className="font-mono text-xs bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">{h.to_status}</span>
                  {h.comment && <p className="mt-1 text-slate-600">"{h.comment}"</p>}
                </div>
                <div className="text-xs text-slate-500">{new Date(h.created_at).toLocaleString()}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
