import api from './client'
import type { PortalNotification } from '@/types'

export const getNotifications = () => api.get<PortalNotification[]>('/api/notifications')
export const markAllRead      = () => api.patch('/api/notifications/read-all')
