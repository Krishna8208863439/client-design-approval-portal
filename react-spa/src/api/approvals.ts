import api from './client'
import type { ApiEnvelope } from './auth'
import type { PaginationMeta } from './clients'

export interface ApprovalHistoryItem {
  id: number
  from_status: string | null
  to_status: string
  comment: string | null
  created_at: string
  actor?: { id: number; name: string; email: string }
  approval_request?: { id: number; design_version_id: number | null; status: string }
}

export interface PendingApprovalItem {
  id: number
  design_id: number
  design_version_id: number | null
  status: string
  due_at: string | null
  created_at: string
  design?: { id: number; title: string; design_code: string | null; status: string; project_id: number }
  version?: { id: number; version_number: number; label: string | null }
}

export const submitInternal = (designId: number | string, comment?: string) =>
  api.post<ApiEnvelope<{ status: string }>>(`/api/v1/designs/${designId}/submit-internal`, { comment })

export const submitClient = (designId: number | string, comment?: string) =>
  api.post<ApiEnvelope<{ status: string }>>(`/api/v1/designs/${designId}/submit-client`, { comment })

export const approveDesign = (designId: number | string, payload: { design_version_id?: number; comment?: string }) =>
  api.post<ApiEnvelope<{ status: string }>>(`/api/v1/designs/${designId}/approve`, payload)

export const requestChanges = (designId: number | string, payload: { design_version_id?: number; comment: string }) =>
  api.post<ApiEnvelope<{ status: string }>>(`/api/v1/designs/${designId}/request-changes`, payload)

export const rejectDesign = (designId: number | string, payload: { design_version_id?: number; comment: string }) =>
  api.post<ApiEnvelope<{ status: string }>>(`/api/v1/designs/${designId}/reject`, payload)

export const getApprovalHistory = (designId: number | string, page = 1) =>
  api.get<ApiEnvelope<ApprovalHistoryItem[]> & { meta?: PaginationMeta }>(
    `/api/v1/designs/${designId}/approval-history`,
    { params: { page } }
  )

export const getPendingApprovals = (page = 1) =>
  api.get<ApiEnvelope<PendingApprovalItem[]> & { meta?: PaginationMeta }>(
    '/api/v1/approvals/pending',
    { params: { page } }
  )
