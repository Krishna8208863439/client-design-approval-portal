import api from './client'
import type { Design, DesignStatus } from '@/types'

export const getDesign    = (id: number) => api.get<Design>(`/api/designs/${id}`)
export const deleteDesign = (id: number) => api.delete(`/api/designs/${id}`)

export const uploadDesign = (data: FormData) =>
  api.post<Design>('/api/designs', data, { headers: { 'Content-Type': 'multipart/form-data' } })

export const updateStatus = (id: number, status: DesignStatus) =>
  api.patch<Design>(`/api/designs/${id}/status`, { status })

export const postComment  = (id: number, content: string) =>
  api.post(`/api/designs/${id}/comments`, { content })

export const uploadRevision = (id: number, data: FormData) =>
  api.post<Design>(`/api/designs/${id}/revision`, data, { headers: { 'Content-Type': 'multipart/form-data' } })

export const getAnnotations  = (id: number) => api.get(`/api/designs/${id}/annotations`)
export const postAnnotation  = (id: number, data: { x: number; y: number; width?: number; height?: number; content: string }) =>
  api.post(`/api/designs/${id}/annotations`, data)
export const updateAnnotation = (designId: number, annotationId: number, data: { content?: string; resolved?: boolean }) =>
  api.patch(`/api/designs/${designId}/annotations/${annotationId}`, data)
export const deleteAnnotation = (designId: number, annotationId: number) =>
  api.delete(`/api/designs/${designId}/annotations/${annotationId}`)
