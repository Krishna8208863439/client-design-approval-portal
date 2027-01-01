import { create } from 'zustand'
import type { User } from '@/types'
import * as authApi from '@/api/auth'

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: { name: string; email: string; password: string; role?: string }) => Promise<void>
  logout: () => Promise<void>
  loadUser: () => Promise<void>
  setUser: (user: User) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user:    null,
  token:   localStorage.getItem('token'),
  loading: false,

  login: async (email, password) => {
    const { data } = await authApi.login(email, password)
    const payload = data.data
    localStorage.setItem('token', payload.token)
    set({ user: payload.user, token: payload.token })
  },

  register: async (formData) => {
    const { data } = await authApi.register(formData)
    const payload = data.data
    localStorage.setItem('token', payload.token)
    set({ user: payload.user, token: payload.token })
  },

  logout: async () => {
    try { await authApi.logout() } catch { /* ignore */ }
    localStorage.removeItem('token')
    set({ user: null, token: null })
  },

  loadUser: async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    set({ loading: true })
    try {
      const { data } = await authApi.me()
      set({ user: data.data, token, loading: false })
    } catch {
      localStorage.removeItem('token')
      set({ user: null, token: null, loading: false })
    }
  },

  setUser: (user) => set({ user }),
}))
