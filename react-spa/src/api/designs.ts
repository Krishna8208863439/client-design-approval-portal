import api from './client'
import type { ApiEnvelope } from './auth'

export interface DesignDetailItem {
  id: number
  design_code: string | null
  title: string
  description: string | null
  status: string
  current_version_number: number
  project_id: number
  project?: { id: number; name: string }
  created_at: string
}

export const uploadDesign = (
  formData: FormData,
  onProgress?: (percent: number) => void
) =>
  api.post<ApiEnvelope<{ id: number; design_code: string; current_version_number: number; file_id: number }>>(
    '/api/v1/designs',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total))
        }
      },
    }
  )

export const bulkUploadDesigns = (
  formData: FormData,
  onProgress?: (percent: number) => void
) =>
  api.post<ApiEnvelope<{
    uploaded: Array<{ index: number; design_id: number; design_code: string; version: number }>
    failed: Array<{ index: number; name: string; error: string }>
  }>>('/api/v1/designs/bulk', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (onProgress && evt.total) {
        onProgress(Math.round((evt.loaded * 100) / evt.total))
      }
    },
  })

export const getDesign = (id: number | string) =>
  api.get<ApiEnvelope<DesignDetailItem>>(`/api/v1/designs/${id}`)

export const getSignedDownloadUrl = (fileId: number | string) =>
  api.get<ApiEnvelope<{ url: string; expires_at: string }>>(`/api/v1/designs/files/${fileId}/signed-url`)
