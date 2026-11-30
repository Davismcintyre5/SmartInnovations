export interface PaginationMeta { total: number; page: number; limit: number; totalPages: number }
export interface Paginated<T> { items: T[]; meta: PaginationMeta }
export interface ApiSuccess<T> { success: true; data: T; meta?: PaginationMeta }
export interface ApiError { success: false; message: string; details?: Record<string, string> | unknown }
export type ApiResponse<T> = ApiSuccess<T> | ApiError

export type UserRole = 'innovator' | 'admin'
export type UserStatus = 'pending' | 'active' | 'rejected' | 'inactive'
export type InnovationStage = 'concept' | 'prototype' | 'live' | 'patented'
export type InnovationStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'inactive'
export type InnovationRevisionStatus = 'draft' | 'pending' | 'rejected'
export type IdeaStatus = 'pending' | 'published' | 'rejected' | 'inactive'
export type CollaborationStatus = 'pending' | 'accepted' | 'declined'
export type ConversationStatus = 'active' | 'blocked'
export type NotificationType = 'approval' | 'rejection' | 'collaboration' | 'comment' | 'message' | 'status_change' | 'system'
export type BackupFrequency = 'hourly' | 'every6h' | 'daily' | 'weekly' | 'monthly'
export type BackupStatus = 'running' | 'completed' | 'failed'
export type Language = 'en' | 'sw'
export type ProfileVisibility = 'public' | 'registered_only'
export type CommentTargetType = 'innovation' | 'idea'
export type CommentStatus = 'visible' | 'hidden' | 'deleted'

export interface FieldRef { id: string; name: string; slug: string }

export interface User {
  id: string; fullName: string; email: string; avatarUrl: string
  location: string; phone: string; whatsapp: string; profession: string
  field: FieldRef | null; bio: string; skills: string[]
  linkedinUrl: string; portfolioUrl: string
  role: UserRole; status: UserStatus
  roles?: UserRole[]
  emailVerified: boolean; emailVerifiedAt: string | null
  approvedBy: string | null; approvedAt: string | null
  rejectionReason: string; lastLoginAt: string | null
  allowCollaborationRequests?: boolean
  createdAt: string; updatedAt: string; deletedAt: string | null
}

export interface PublicUser {
  id: string; fullName: string; profession: string; avatarUrl: string
  location?: string; bio?: string; skills?: string[]
  allowCollaborationRequests?: boolean
}

export interface PublicInnovatorProfile extends PublicUser {
  bio: string; skills: string[]
  linkedinUrl: string; portfolioUrl: string; field: FieldRef | null
  phone: string; whatsapp: string; email: string
  createdAt: string; allowCollaborationRequests: boolean
}

export interface UserSettings {
  id: string; user: string
  showContact: boolean; showEmail: boolean; allowCollaborationRequests: boolean
  defaultField: string | null; defaultStage: InnovationStage
  notifyEmail: boolean; notifySms: boolean; notifyInapp: boolean
  notifyCollaboration: boolean; notifyComments: boolean
  profileVisibility: ProfileVisibility; language: Language
  createdAt: string; updatedAt: string
}

export interface Field {
  id: string; name: string; slug: string; description: string
  sortOrder: number; isActive: boolean; createdAt: string; updatedAt: string
}

export interface InnovationImage { url: string; publicId: string }

export interface InnovationRevision {
  title: string; oneLiner: string; field: FieldRef | null
  tags: string[]; problem: string; solution: string
  stage: InnovationStage; images: InnovationImage[]
  videoUrl: string; collaborationNeeds: string[]
  status: InnovationRevisionStatus; rejectionReason: string
  submittedAt: string | null
}

export interface Innovation {
  id: string; owner: PublicUser | User
  title: string; oneLiner: string; field: FieldRef | null
  tags: string[]; problem: string; solution: string
  stage: InnovationStage; images: InnovationImage[]
  videoUrl: string; collaborationNeeds: string[]
  status: InnovationStatus; isActive: boolean; featured: boolean
  views: number; publishedAt: string | null; rejectionReason: string
  pendingRevision?: InnovationRevision | null
  createdAt: string; updatedAt: string
}

export interface PublicInnovatorProfileResponse {
  profile: PublicInnovatorProfile
  innovations: Innovation[]
}

export interface Idea {
  id: string; author: PublicUser | User
  title: string; description: string; field: FieldRef | null
  tags: string[]; status: IdeaStatus; likes: string[]; likesCount: number
  rejectionReason: string; createdAt: string; updatedAt: string
}

export interface Comment {
  id: string; author: PublicUser | User
  targetType: CommentTargetType; targetId: string
  body: string; status: CommentStatus; parentComment: string | null
  createdAt: string; updatedAt: string
}

export interface CollaborationRequest {
  id: string
  innovation: Pick<Innovation, 'id' | 'title' | 'images'>
  fromUser: PublicUser | User; toUser: PublicUser | User
  message: string; status: CollaborationStatus
  respondedAt: string | null; createdAt: string; updatedAt: string
}

export interface Message {
  id: string; conversation: string; sender: PublicUser | User
  body: string; readAt: string | null; editedAt: string | null; deletedAt: string | null
  createdAt: string; updatedAt: string
}

export interface Conversation {
  id: string; participants: (PublicUser | User)[]
  innovation: Pick<Innovation, 'id' | 'title'> | null
  subject: string
  lastMessage: Pick<Message, 'id' | 'body' | 'createdAt' | 'sender'> | null
  lastMessageAt: string | null
  unreadCounts: Record<string, number>
  hiddenFor: string[]; status: ConversationStatus; startedBy: string
  createdAt: string; updatedAt: string
}

export interface ConversationDetail { conversation: Conversation; messages: Message[] }

export interface Notification {
  id: string; user: string; type: NotificationType
  title: string; body: string; link: string
  read: boolean; readAt: string | null
  meta: Record<string, unknown>
  createdAt: string; updatedAt: string
}

export interface SocialLinks {
  facebook: string; twitter: string; instagram: string; linkedin: string; youtube: string
}

export interface CustomLink { label: string; url: string; sortOrder: number }

export interface PublicSettings {
  siteName: string; registrationOpen: boolean; schoolName: string
  publicMaintenanceMode: boolean; portalMaintenanceMode: boolean
  supportEmail: string; supportPhone: string; supportWhatsapp: string
  schoolAddress: string; schoolWebsite: string; contactHours: string
  admissionUrl: string; admissionLabel: string
  socialLinks: SocialLinks; customLinks: CustomLink[]
  footerText: string; announcement: string; year: number
}

export interface SiteSettings extends PublicSettings {
  id: string; featuredLimit: number
  updatedBy: string | null; updatedAt: string
}

export interface LegalSection { heading: string; body: string }

export interface LegalDocument {
  id: string; slug: string; title: string; summary: string
  sections: LegalSection[]; version: string
  lastUpdated: string; effectiveDate: string | null
  isActive: boolean; updatedBy: string | null
  createdAt: string; updatedAt: string
}

export interface LegalDocumentSummary {
  slug: string; title: string; summary: string
  version: string; lastUpdated: string
}

export interface Backup {
  id: string; filename: string; url: string; sizeBytes: number
  collections: string[]; counts: Record<string, number>
  status: BackupStatus; error: string; createdBy: string | null
  emailedTo: string[]; durationMs: number
  createdAt: string; updatedAt: string
}

export interface AdminBackupSettings {
  user: string
  backup: {
    enabled: boolean; frequency: BackupFrequency
    hour: number; minute: number; dayOfWeek: number; dayOfMonth: number
    collections: string[]; emailOnCompletion: boolean
    emailRecipients: string[]; keepLast: number
  }
  createdAt: string; updatedAt: string
}

export interface AuthUser {
  id: string; fullName: string; email: string
  role: UserRole; status: UserStatus
  roles?: UserRole[]
  avatarUrl?: string; emailVerified?: boolean
}

export interface AuthResponse { user: AuthUser; accessToken: string }
export interface MeResponse { user: User; settings: UserSettings }

export interface RegisterPayload {
  fullName: string; email: string; password: string
  phone?: string; whatsapp?: string; location?: string
  profession?: string; field?: string; bio?: string
  skills?: string[]; linkedinUrl?: string; portfolioUrl?: string
}

export interface LoginPayload { email: string; password: string }

export interface InnovationPayload {
  title: string; oneLiner: string; field: string
  tags?: string[]; problem?: string; solution?: string
  stage: InnovationStage; videoUrl?: string; collaborationNeeds?: string[]
}

export interface IdeaPayload {
  title: string; description: string; field: string; tags?: string[]
}

export interface MessagePayload { body: string }
export interface StartConversationPayload { recipientId: string; innovationId?: string; subject?: string }

export interface PaginationParams { page?: number; limit?: number }

export interface InnovationListParams extends PaginationParams {
  field?: string; stage?: InnovationStage; tag?: string; featured?: boolean; q?: string
}

export interface IdeaListParams extends PaginationParams {
  field?: string; tag?: string; q?: string
}

export interface AdminUserListParams extends PaginationParams {
  status?: UserStatus; role?: UserRole; q?: string
}

export interface AdminInnovationListParams extends PaginationParams {
  status?: InnovationStatus; field?: string; featured?: boolean; q?: string
}

export interface CommentListParams extends PaginationParams {
  targetType: CommentTargetType; targetId: string
}

export interface InnovatorStats {
  innovations: { total: number; published: number; drafts: number }
  ideas: { total: number; published: number }
  collaboration: { inbox: number; pending: number; sent: number }
  views: number; likesReceived: number
}

export interface AdminStats {
  users: { total: number; pending: number; active: number; inactive: number }
  innovations: { total: number; pending: number; published: number; draft: number }
  ideas: { total: number; pending: number; published: number }
  collaborationPending: number; conversations: number; backups: number
  views: { total: number; topViewed: Pick<Innovation, 'id' | 'title' | 'views' | 'images'>[] }
  likesReceived: number
  recent: {
    users: Pick<User, 'id' | 'fullName' | 'email' | 'role' | 'status' | 'avatarUrl' | 'createdAt'>[]
    innovations: Pick<Innovation, 'id' | 'title' | 'status' | 'views' | 'images' | 'createdAt'>[]
  }
}

export interface AdminHealth {
    status: 'healthy' | 'degraded'
    timestamp: string
    checkedInMs: number
  version: { name: string; version: string; env: string }
    overall: { up: number; total: number }
    server: {
      status: 'up'
      url: string
      env: string
      node: string
      version: string
      hostname: string
      platform: string
      platformFull: string
      arch: string
      pid: number
      uptimeSeconds: number
      uptimeHuman: string
      startedAt: string
      cpu: { cores: number; model: string; loadAvg: number[] }
      memory: {
        rssMb: number
        heapUsedMb: number
        heapTotalMb: number
        externalMb: number
        freeSystemMb: number
        totalSystemMb: number
      }
    }
    database: {
      status: 'up' | 'down' | 'connecting' | 'disconnecting' | 'unknown'
      type: string
      host: string
      database: string
      pingMs: number | null
      collections: number | null
      documents: number | null
      error?: string
    }
    redis: {
      status: 'up' | 'down' | 'skip'
      enabled: boolean
      host: string
      pingMs?: number
      memoryUsed: string | null
      error?: string
    }
    cloudinary: {
      status: 'configured' | 'missing'
      cloud: string
      folder: string
      apiKeySet: boolean
      sdk: string
    }
    hdmBridge: {
      status: 'configured' | 'missing'
      fromEmail: string
      fromName: string
      smsEnabled: boolean
      smsSender: string
      smsType: string
    }
    hdmai: { status: 'configured' | 'missing'; model: string }
    cors: string[]
    config: {
      siteName: string
      appUrl: string
      adminUrl: string
      maintenanceMode: boolean
      publicMaintenanceMode: boolean
      portalMaintenanceMode: boolean
      rateLimit: { windowMs: number; max: number; authMax: number }
      keepAlive: { enabled: boolean; verbose: boolean }
    }
    counts: {
      users: number
      innovations: number
      ideas: number
      conversations: number
      messages: number
      messages24h: number
      backups: number
    } | { error: string } | null
    events: null
  }