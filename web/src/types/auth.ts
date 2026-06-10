// types/auth.ts

export type UserRole = "ADMIN" | "MANAGER" | "CLIENT";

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
  avatarUrl: string;
  managerProfileId?: string;
}

// types/auth.ts

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  remember_me: boolean;
  user: User;
}
export interface LoginCredentials {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface RefreshTokenResponse {
  refresh_token?: string;
  access_token?: string;
  remember_me?: boolean;
  user?: User;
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

export interface UserQueryParams {
  page?: number;
  limit?: number;
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  sortBy?:
    | "createdAt"
    | "email"
    | "firstName"
    | "lastName"
    | "loginCount"
    | "updatedAt";
  sortOrder?: "asc" | "desc";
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

export interface CreateUserData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role?: UserRole;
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

export interface LoginHistoryEntry {
  id: string;
  loginAt: string;
  logoutAt: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  successful: boolean;
  failureReason: string | null;
}

export interface UserActivity {
  data: LoginHistoryEntry[];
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

export interface BulkOperationResponse {
  count: number;
  message: string;
}

export interface LogoutAllResponse {
  message: string;
  sessionsTerminated: number;
}
