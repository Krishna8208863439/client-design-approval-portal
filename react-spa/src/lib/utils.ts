import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export const formatDate = (d: string) =>
  new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(d))

export const formatDateTime = (d: string) =>
  new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d))

export const statusColor = (s: string) => ({
  APPROVED:           'bg-green-100 text-green-800',
  REJECTED:           'bg-red-100 text-red-800',
  REVISION_REQUESTED: 'bg-yellow-100 text-yellow-800',
  PENDING:            'bg-blue-100 text-blue-800',
  ACTIVE:             'bg-green-100 text-green-800',
  ARCHIVED:           'bg-gray-100 text-gray-800',
  COMPLETED:          'bg-purple-100 text-purple-800',
}[s] ?? 'bg-gray-100 text-gray-800')

export const statusLabel = (s: string) =>
  s === 'REVISION_REQUESTED' ? 'Revision Requested' : s.charAt(0) + s.slice(1).toLowerCase()

export const roleColor = (r: string) => ({
  ADMIN:    'bg-purple-100 text-purple-800',
  DESIGNER: 'bg-blue-100 text-blue-800',
  CLIENT:   'bg-green-100 text-green-800',
}[r] ?? 'bg-gray-100 text-gray-800')
