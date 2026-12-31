import api from './client'
import type { User } from '@/types'

export const register = (data: { name: string; email: string; password: string; role?: string }) =>
  api.post<{ user: User; token: string }>('/api/auth/register', data)

export const login = (email: string, password: string) =>
  api.post<{ user: User; token: string }>('/api/auth/login', { email, password })

export const logout = () => api.post('/api/auth/logout')

export const me = () => api.get<User>('/api/auth/me')
