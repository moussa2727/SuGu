// ============================================================================
// TYPES
// ============================================================================
// types/auth.ts

export type UserRole = 'ADMIN' | 'MANAGER' | 'CLIENT';

// types/auth.ts
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  canLogin: boolean;
  isTemporarilyLoggedOut: boolean;
  logoutUntil: string | null;
  lastLogin: string | null;
  lastLogout: string | null;
  loginCount: number;
  logoutCount: number;
  createdAt: string;
  updatedAt: string;
  avatarUrl: string | null;
  managerProfileId?: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  remember_me: boolean;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
}

export interface ChangePasswordData {
  old_password: string;
  new_password: string;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  token: string;
  new_password: string;
}

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
}

export interface ApiResponse<T = unknown> {
  message?: string;
  data?: T;
}

// Types pour la gestion des utilisateurs (admin)
export interface UserQueryParams {
  page?: number;
  limit?: number;
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UsersListResponse {
  data: User[];
  total: number;
  page: number;
  limit: number;
}

export interface UserStats {
  total: number;
  active: number;
  inactive: number;
  admin: number;
  client: number;
  manager: number;
  createdLast30Days: number;
  activeLast30Days: number;
}

export interface AdminUpdateUserData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: UserRole;
}

export interface UpdateUserStatusData {
  isActive: boolean;
  logoutUntil?: string;
  reason?: string;
}

export interface UpdateRoleData {
  role: UserRole;
  reason?: string;
}

export interface Session {
  id: string;
  sessionId: string;
  lastActivity: string;
  createdAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  deviceInfo: Record<string, unknown> | null;
}

export interface UserActivity {
  data: Array<{
    id: string;
    loginAt: string;
    logoutAt: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    successful: boolean;
    failureReason: string | null;
  }>;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UserSearchResult {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface UserExportData {
  profile: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: UserRole;
    createdAt: string;
    updatedAt: string;
  };
  statistics: {
    loginCount: number;
    lastLogin: string | null;
    contactCount: number;
  };
  sessions: Array<{
    createdAt: string;
    lastActivity: string;
    ipAddress: string | null;
    userAgent: string | null;
  }>;
  contacts: Array<{
    message: string;
    adminResponse: string | null;
    createdAt: string;
  }>;
  exportDate: string;
}

export interface BulkUserOperationData {
  userIds: string[];
  reason?: string;
}