import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getPendingApprovals, type PendingApprovalItem } from '@/api/approvals'
import { CheckSquare, AlertCircle } from 'lucide-react'

const FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REVISION_REQUESTED', 'REJECTED'] as const

export default function ReviewQueuePage() {
  const [items, setItems] = useState<PendingApprovalItem[]>([])
  const [filter, setFilter] = useState<string>('PENDING')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadQueue = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await getPendingApprovals()
      setItems(data.data ?? [])
    } catch {
      setError('Failed to load review queue.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadQueue()
  }, [loadQueue])

  const filtered = filter === 'ALL' ? items : items.filter((i) => i.status === filter)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Review Queue</h1>
          <p className="text-sm text-slate-600">Designs awaiting your review and approval.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                filter === f
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {f.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-center gap-2 text-sm text-red-700" role="alert">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500" role="status">
          Loading review queue...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <CheckSquare className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="mt-3 text-base font-medium text-slate-900">Queue is clear</h2>
          <p className="mt-1 text-sm text-slate-500">No designs match the selected filter.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Design</th>
                  <th className="px-4 py-3">Version</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">
                      <Link to={`/designs/${item.design_id}`} className="text-indigo-600 hover:underline">
                        {item.design?.title ?? `Design #${item.design_id}`}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      v{item.version?.version_number ?? 1}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.due_at ? new Date(item.due_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
