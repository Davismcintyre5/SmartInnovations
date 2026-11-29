import type {
  InnovationStage, InnovationStatus, IdeaStatus, UserStatus, UserRole, BackupFrequency,
} from '@/types';

export const INNOVATION_STAGES: InnovationStage[] = ['concept', 'prototype', 'live', 'patented'];
export const INNOVATION_STATUSES: InnovationStatus[] = ['draft', 'pending', 'published', 'rejected', 'inactive'];
export const IDEA_STATUSES: IdeaStatus[] = ['pending', 'published', 'rejected', 'inactive'];
export const USER_STATUSES: UserStatus[] = ['pending', 'active', 'rejected', 'inactive'];
export const USER_ROLES: UserRole[] = ['innovator', 'admin'];
export const BACKUP_FREQUENCIES: BackupFrequency[] = ['hourly', 'every6h', 'daily', 'weekly', 'monthly'];

export const MAX_INNOVATION_IMAGES = 6;
export const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_INNOVATION_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_BACKUP_UPLOAD_BYTES = 50 * 1024 * 1024;
export const MAX_BIO_LENGTH = 500;
export const MAX_TITLE_LENGTH = 120;
export const MAX_ONE_LINER_LENGTH = 160;
export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_COMMENT_LENGTH = 1000;
export const MAX_SKILLS = 20;
export const MAX_TAGS = 10;

export const ROUTES = {
  home: '/',
  innovations: '/innovations',
  innovationDetail: (id: string) => `/innovations/${id}`,
  ideas: '/ideas',
  ideaDetail: (id: string) => `/ideas/${id}`,
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  verifyEmail: '/verify-email',
  pendingApproval: '/pending-approval',
  legal: (slug: string) => `/legal/${slug}`,
  about: '/about',
} as const;

export const PORTAL_ROUTES = {
  dashboard: '/portal',
  innovations: '/portal/innovations',
  newInnovation: '/portal/innovations/new',
  editInnovation: (id: string) => `/portal/innovations/${id}`,
  ideas: '/portal/ideas',
  collaborations: '/portal/collaborations',
  conversations: '/portal/conversations',
  conversationDetail: (id: string) => `/portal/conversations/${id}`,
  notifications: '/portal/notifications',
  profile: '/portal/profile',
  settings: '/portal/settings',
} as const;

export const ADMIN_ROUTES = {
  dashboard: '/admin',
  users: '/admin/users',
  userDetail: (id: string) => `/admin/users/${id}`,
  innovations: '/admin/innovations',
  innovationDetail: (id: string) => `/admin/innovations/${id}`,
  ideas: '/admin/ideas',
  ideaDetail: (id: string) => `/admin/ideas/${id}`,
  fields: '/admin/fields',
  legal: '/admin/legal',
  legalEdit: (id: string) => `/admin/legal/${id}`,
  legalNew: '/admin/legal/new',
  settings: '/admin/settings',
  backups: '/admin/backups',
  conversations: '/admin/conversations',
  conversationDetail: (id: string) => `/admin/conversations/${id}`,
  health: '/admin/health',
} as const;

export const STAGE_LABELS: Record<InnovationStage, string> = {
  concept: 'Concept',
  prototype: 'Prototype',
  live: 'Live',
  patented: 'Patented',
};

export const INNOVATION_STATUS_LABELS: Record<InnovationStatus, string> = {
  draft: 'Draft',
  pending: 'Pending',
  published: 'Published',
  rejected: 'Rejected',
  inactive: 'Inactive',
};

export const IDEA_STATUS_LABELS: Record<IdeaStatus, string> = {
  pending: 'Pending',
  published: 'Published',
  rejected: 'Rejected',
  inactive: 'Inactive',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  pending: 'Pending',
  active: 'Active',
  rejected: 'Rejected',
  inactive: 'Inactive',
};

export const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  published: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  inactive: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  declined: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  running: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
};

export const DEFAULT_PAGE_SIZE = 20;
export const DEBOUNCE_MS = 300;