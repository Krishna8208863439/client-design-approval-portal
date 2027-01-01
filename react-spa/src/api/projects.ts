import api from './client'
import type { ApiEnvelope } from './auth'
import type { PaginationMeta } from './clients'

export interface ProjectItem {
  id: number
  name: string
  description: string | null
  category: string | null
  status: 'ACTIVE' | 'ARCHIVED' | 'COMPLETED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  start_date: string | null
  due_date: string | null
  client_id: number | null
  designer_id: number
  designs_count?: number
  client?: { id: number; name: string }
  designer?: { id: number; name: string; email: string }
  created_at: string
}

export interface ProjectProgressSummary {
  project_id: number
  total_designs: number
  pending: number
  approved: number
  rejected: number
  revision_requested: number
}

export interface ProjectFileItem {
  id: number
  project_id: number
  original_name: string
  mime_type: string
  file_size: number
  created_at: string
}

export const listProjects = (params: {
  search?: string
  client_id?: number
  status?: string
  priority?: string
  page?: number
  per_page?: number
}) => api.get<ApiEnvelope<ProjectItem[]> & { meta: PaginationMeta }>('/api/v1/projects', { params })

export const createProject = (payload: {
  name: string
  description?: string
  client_id: number
  category?: string
  priority?: string
  status?: string
  start_date?: string
  due_date?: string
}) => api.post<ApiEnvelope<ProjectItem>>('/api/v1/projects', payload)

export const getProject = (id: number | string) =>
  api.get<ApiEnvelope<ProjectItem>>(`/api/v1/projects/${id}`)

export const updateProject = (id: number | string, payload: Partial<ProjectItem>) =>
  api.patch<ApiEnvelope<ProjectItem>>(`/api/v1/projects/${id}`, payload)

export const archiveProject = (id: number | string) =>
  api.post<ApiEnvelope<ProjectItem>>(`/api/v1/projects/${id}/archive`)

export const assignProjectMember = (id: number | string, payload: { user_id: number; role: string }) =>
  api.post<ApiEnvelope<unknown>>(`/api/v1/projects/${id}/members`, payload)

export const removeProjectMember = (id: number | string, userId: number) =>
  api.delete<ApiEnvelope<null>>(`/api/v1/projects/${id}/members/${userId}`)

export const getProjectFiles = (id: number | string) =>
  api.get<ApiEnvelope<ProjectFileItem[]>>(`/api/v1/projects/${id}/files`)

export const getProjectProgressSummary = (id: number | string) =>
  api.get<ApiEnvelope<ProjectProgressSummary>>(`/api/v1/projects/${id}/progress-summary`)
