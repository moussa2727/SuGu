/**
 * Types pour les utilisateurs
 * Correspondance stricte avec les DTOs du backend
 */
import { UserRole } from './auth.types';

/**
 * User Response DTO Interface
 * Correspondance stricte avec UserResponseDto du backend
 */
export interface UserResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  canLogin: boolean;
  isTemporarilyLoggedOut: boolean;
  logoutUntil: string | null;
  lastLogout: string | null;
  lastLogin: string | null;
  loginCount: number;
  logoutCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Users List Response DTO Interface
 * Correspondance stricte avec UsersListResponseDto du backend
 */
export interface UsersListResponseDto {
  data: UserResponseDto[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Create User Data Interface
 * Correspondance stricte avec CreateUserDto du backend
 */
export interface CreateUserData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
}

/**
 * Update User Data Interface
 * Correspondance stricte avec UpdateUserDto du backend
 */
export interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

/**
 * Update Profile Data Interface
 * Correspondance stricte avec UpdateProfileDto du backend (ADMIN uniquement)
 */
export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  password?: string;
}

/**
 * Admin Update User Data Interface
 * Correspondance stricte avec AdminUpdateUserDto du backend
 */
export interface AdminUpdateUserData {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

/**
 * Update User Status Data Interface
 * Correspondance stricte avec UpdateUserStatusDto du backend
 */
export interface UpdateUserStatusData {
  isActive: boolean;
  logoutUntil?: string;
  reason?: string;
}

/**
 * User Query Data Interface
 * Correspondance stricte avec UserQueryDto du backend
 */
export interface UserQueryData {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * User Session Entity Interface
 * Correspondance stricte avec UserSession du backend
 */
export interface UserSession {
  id: string;
  userId: string;
  token: string;
  refreshToken: string;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: Date;
  createdAt: Date;
  lastUsedAt?: Date;
  isRevoked: boolean;
}

/**
 * User Activity Entity Interface
 * Correspondance stricte avec UserActivity du backend
 */
export interface UserActivity {
  id: string;
  userId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

/**
 * User Entity Interface
 * Correspondance stricte avec UserEntity du backend
 */
export interface UserEntity {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  logoutUntil: Date | null;
  lastLogout: Date | null;
  logoutCount: number;
  lastLogin: Date | null;
  loginCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * User Safe Entity Interface (sans mot de passe)
 * Correspondance stricte avec UserSafeEntity du backend
 */
export interface UserSafeEntity extends UserEntity {
  fullName: string;
  canLogin: boolean;
  isTemporarilyLoggedOut: boolean;
  activeSessions: number;
}

/**
 * User Session Entity Interface
 * Correspondance stricte avec UserSessionEntity du backend
 */
export interface UserSessionEntity {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  isActive: boolean;
  lastActivity: Date;
  ipAddress: string | null;
  userAgent: string | null;
  deviceInfo: {
    browser: string;
    os: string;
    device: string;
    isMobile: boolean;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * User Active Sessions Entity Interface
 * Correspondance stricte avec UserActiveSessionsEntity du backend
 */
export interface UserActiveSessionsEntity {
  userId: string;
  total: number;
  maxAllowed: number;
  sessions: UserSessionEntity[];
  canCreateNewSession: boolean;
}

/**
 * User Login History Entity Interface
 * Correspondance stricte avec UserLoginHistoryEntity du backend
 */
export interface UserLoginHistoryEntity {
  id: string;
  userId: string;
  loginAt: Date;
  logoutAt: Date | null;
  ipAddress: string | null;
  userAgent: string | null;
  location: {
    country?: string;
    city?: string;
    coordinates?: [number, number];
  } | null;
  duration: number | null;
  successful: boolean;
  failureReason?: string;
}

/**
 * User Statistics Entity Interface
 * Correspondance stricte avec UserStatisticsEntity du backend
 */
export interface UserStatisticsEntity {
  total: number;
  active: number;
  inactive: number;
  byRole: {
    [key in UserRole]?: number;
  };
  newUsers: {
    loginCount: number;
  };
  loginStats: {
    averageLoginsPerUser: number;
    usersLoggedInToday: number;
    usersLoggedInThisWeek: number;
  };
  topUsers: {
    id: string;
    fullName: string;
    email: string;
    loginCount: number;
  }[];
}

/**
 * User Preferences Entity Interface
 * Correspondance stricte avec UserPreferencesEntity du backend
 */
export interface UserPreferencesEntity {
  userId: string;
  language: 'fr' | 'en';
  timezone: string;
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  theme: 'light' | 'dark' | 'system';
  dashboardLayout?: Record<string, unknown>;
  updatedAt: Date;
}

export { UserRole };
