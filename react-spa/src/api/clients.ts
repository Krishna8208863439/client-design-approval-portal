import api from './client'
import type { ApiEnvelope } from './auth'

export interface ClientItem {
  id: number
  name: string
  slug: string
  company_email: string | null
  phone: string | null
  website: string | null
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'
  projects_count?: number
  client_users_count?: number
  created_at: string
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface PaginatedClientsResponse {
  success: boolean
  message: string
  data: ClientItem[]
  meta: PaginationMeta
}

export const listClients = (params: {
  search?: string
  status?: string
  page?: number
  per_page?: number
}) => api.get<PaginatedClientsResponse>('/api/v1/clients', { params })

export interface ClientApprovalSummary {
  client_id: number
  total_projects: number
  pending: number
  approved: number
  rejected: number
  revision_requested: number
}

export interface ClientUserMember {
  id: number
  client_id: number
  user_id: number
  role: 'OWNER' | 'REVIEWER' | 'VIEWER'
  is_primary: boolean
  user?: {
    id: number
    name: string
    email: string
    is_active: boolean
  }
}

export const createClient = (payload: FormData) =>
  api.post<ApiEnvelope<ClientItem>>('/api/v1/clients', payload, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

export const getClient = (id: number | string) =>
  api.get<ApiEnvelope<ClientItem>>(`/api/v1/clients/${id}`)

export const updateClient = (id: number | string, payload: Partial<ClientItem>) =>
  api.patch<ApiEnvelope<ClientItem>>(`/api/v1/clients/${id}`, payload)

export const deactivateClient = (id: number | string) =>
  api.post<ApiEnvelope<ClientItem>>(`/api/v1/clients/${id}/deactivate`)

export const getClientProjects = (id: number | string, page = 1) =>
  api.get<ApiEnvelope<Array<{
    id: number
    name: string
    status: string
    designs_count?: number
    designer?: { id: number; name: string; email: string }
    created_at: string
  }>> & { meta?: PaginationMeta }>(`/api/v1/clients/${id}/projects`, { params: { page } })

export const getClientApprovalSummary = (id: number | string) =>
  api.get<ApiEnvelope<ClientApprovalSummary>>(`/api/v1/clients/${id}/approval-summary`)

export const getClientUsers = (id: number | string) =>
  api.get<ApiEnvelope<ClientUserMember[]>>(`/api/v1/clients/${id}/users`)

export const inviteClientUser = (id: number | string, payload: { email: string; role: 'OWNER' | 'REVIEWER' | 'VIEWER' }) =>
  api.post<ApiEnvelope<{ email: string; role: string; expires_at: string }>>(`/api/v1/clients/${id}/users/invite`, payload)

export const updateClientUserRole = (clientId: number | string, userId: number, role: 'OWNER' | 'REVIEWER' | 'VIEWER') =>
  api.patch<ApiEnvelope<ClientUserMember>>(`/api/v1/clients/${clientId}/users/${userId}/role`, { role })

export const deactivateClientUser = (clientId: number | string, userId: number) =>
  api.post<ApiEnvelope<null>>(`/api/v1/clients/${clientId}/users/${userId}/deactivate`)

export const resendClientInvitation = (clientId: number | string, email: string) =>
  api.post<ApiEnvelope<{ email: string; expires_at: string }>>(`/api/v1/clients/${clientId}/users/resend-invite`, { email })
