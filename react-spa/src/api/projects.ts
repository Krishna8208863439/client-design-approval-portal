import api from './client'
import type { Project } from '@/types'

export const getProjects = () => api.get<Project[]>('/api/projects')
export const getProject  = (id: number) => api.get<Project>(`/api/projects/${id}`)
export const createProject = (data: { name: string; description?: string; client_emails?: string[] }) =>
  api.post<Project>('/api/projects', data)
export const updateProject = (id: number, data: Partial<{ name: string; description: string; status: string }>) =>
  api.patch<Project>(`/api/projects/${id}`, data)
export const deleteProject = (id: number) => api.delete(`/api/projects/${id}`)
export const addClient     = (projectId: number, email: string) =>
  api.post(`/api/projects/${projectId}/clients`, { email })
export const removeClient  = (projectId: number, userId: number) =>
  api.delete(`/api/projects/${projectId}/clients/${userId}`)
