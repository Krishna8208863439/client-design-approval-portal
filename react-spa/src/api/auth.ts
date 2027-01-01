import api from './client'
import type { User } from '@/types'

export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

export const register = (data: { name: string; email: string; password: string; role?: string }) =>
  api.post<ApiEnvelope<{ user: User; token: string }>>('/api/v1/auth/register', data)

export const login = (email: string, password: string) =>
  api.post<ApiEnvelope<{ user: User; token: string }>>('/api/v1/auth/login', { email, password })

export const logout = () => api.post('/api/v1/auth/logout')

export const me = () => api.get<ApiEnvelope<User>>('/api/v1/auth/me')

export const forgotPassword = (email: string) =>
  api.post<ApiEnvelope<null>>('/api/v1/auth/forgot-password', { email })

export const resetPassword = (data: {
  email: string
  token: string
  password: string
  password_confirmation: string
}) => api.post<ApiEnvelope<null>>('/api/v1/auth/reset-password', data)

export const acceptInvitation = (data: {
  token: string
  name: string
  password: string
  password_confirmation: string
}) => api.post<ApiEnvelope<{ user: User; token: string }>>('/api/v1/auth/accept-invitation', data)

export const getProfile = () => api.get<ApiEnvelope<User>>('/api/v1/profile')

export const updateProfile = (data: { name?: string; image?: string | null }) =>
  api.patch<ApiEnvelope<User>>('/api/v1/profile', data)
