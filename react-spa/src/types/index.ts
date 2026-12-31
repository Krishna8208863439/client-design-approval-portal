export type Role = 'ADMIN' | 'DESIGNER' | 'CLIENT'
export type DesignStatus = 'PENDING' | 'APPROVED' | 'REVISION_REQUESTED' | 'REJECTED'
export type ProjectStatus = 'ACTIVE' | 'ARCHIVED' | 'COMPLETED'
export type NotificationType =
  | 'DESIGN_UPLOADED'
  | 'DESIGN_APPROVED'
  | 'DESIGN_REJECTED'
  | 'REVISION_REQUESTED'
  | 'COMMENT_ADDED'
  | 'PROJECT_CREATED'

export interface User {
  id: number
  name: string | null
  email: string
  role: Role
  image: string | null
  created_at: string
}

export interface Project {
  id: number
  name: string
  description: string | null
  status: ProjectStatus
  designer: User
  clients: User[]
  designs?: Design[]
  designs_count?: number
  created_at: string
  updated_at: string
}

export interface Design {
  id: number
  title: string
  description: string | null
  file_url: string
  file_type: string
  public_id: string | null
  version: number
  status: DesignStatus
  project_id: number
  project?: Project
  comments?: Comment[]
  revisions?: Revision[]
  created_at: string
  updated_at: string
}

export interface Comment {
  id: number
  content: string
  author: User
  created_at: string
}

export interface Revision {
  id: number
  file_url: string
  file_type: string
  version: number
  note: string | null
  created_at: string
}

export interface Annotation {
  id: number
  x: number
  y: number
  width: number
  height: number
  content: string
  resolved: boolean
  author: User
  created_at: string
}

export interface PortalNotification {
  id: number
  title: string
  message: string
  type: NotificationType
  read: boolean
  link: string | null
  created_at: string
}

export interface DashboardStats {
  total_projects: number
  total_designs: number
  total_users?: number
  pending_designs: number
  approved_designs?: number
}
