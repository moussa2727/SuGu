// services/user.service.ts

import { apiClient } from '@/lib/api-client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

import type {
  User,
  UsersListResponse,
  UserStats,
  UserQueryParams,
  CreateUserData,
  AdminUpdateUserData,
  UpdateUserStatusData,
  UpdateRoleData,
  Session,
  UserActivity,
  UserExportData,
  UserSearchResult,
  BulkOperationResponse,
  LogoutAllResponse,
} from '@/types/auth';

export interface UpdateAdminProfileData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  password?: string;
  avatar?: File;
}

class UserService {
  private static instance: UserService;

  static getInstance(): UserService {
    if (!UserService.instance) {
      UserService.instance = new UserService();
    }
    return UserService.instance;
  }

  async createUser(data: CreateUserData): Promise<User> {
    return apiClient.post<User>('/admin/users', data);
  }

  // services/user.service.ts - méthode getAllUsers corrigée

async getAllUsers(params: UserQueryParams = {}): Promise<UsersListResponse> {
  const queryParams: Record<string, unknown> = {};
  
  if (params.page !== undefined) queryParams.page = params.page;
  if (params.limit !== undefined) queryParams.limit = params.limit;
  if (params.role !== undefined) queryParams.role = params.role;
  if (params.isActive !== undefined) queryParams.isActive = params.isActive;
  if (params.search !== undefined) queryParams.search = params.search;
  if (params.sortBy !== undefined) queryParams.sortBy = params.sortBy;
  if (params.sortOrder !== undefined) queryParams.sortOrder = params.sortOrder;
  
  return apiClient.get<UsersListResponse>('/admin/users', queryParams);
}

  async getStatistics(): Promise<UserStats> {
    return apiClient.get<UserStats>('/admin/users/statistics');
  }

  async searchUsers(query: string, limit: number = 10): Promise<UserSearchResult[]> {
    return apiClient.get<UserSearchResult[]>('/admin/users/search', { q: query, limit });
  }

  async exportUsersToCsv(): Promise<Blob> {
    const response = await fetch(`${API_BASE_URL}/admin/users/export/csv`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message ?? "Erreur lors de l'export CSV");
    }
    return response.blob();
  }

  async getUserById(id: string): Promise<User> {
    return apiClient.get<User>(`/admin/users/${id}`);
  }

  async getUserByEmail(email: string): Promise<User> {
    return apiClient.get<User>(`/admin/users/email/${encodeURIComponent(email)}`);
  }

  async updateUser(id: string, data: AdminUpdateUserData): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${id}`, data);
  }

  async updateAdminProfile(data: UpdateAdminProfileData): Promise<User> {
    if (data.avatar) {
      const formData = new FormData();
      if (data.firstName) formData.append('firstName', data.firstName);
      if (data.lastName) formData.append('lastName', data.lastName);
      if (data.phone) formData.append('phone', data.phone);
      if (data.password) formData.append('password', data.password);
      formData.append('avatar', data.avatar);

      const response = await fetch(`${API_BASE_URL}/admin/profile`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message ?? 'Erreur lors de la mise à jour du profil');
      }

      return response.json();
    }

    const { avatar: _, ...jsonData } = data;
    return apiClient.patch<User>('/admin/profile', jsonData);
  }

  async updateUserStatus(id: string, data: UpdateUserStatusData): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${id}/status`, data);
  }

  async updateUserRole(id: string, data: UpdateRoleData): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${id}/role`, data);
  }

  async suspendUser(id: string, until: string, reason: string): Promise<User> {
    return apiClient.post<User>(`/admin/users/${id}/suspend`, { until, reason });
  }

  async unsuspendUser(id: string): Promise<User> {
    return apiClient.post<User>(`/admin/users/${id}/unsuspend`);
  }

  async deleteUser(id: string): Promise<void> {
    await apiClient.delete<void>(`/admin/users/${id}`);
  }

  async getUserSessions(id: string): Promise<Session[]> {
    return apiClient.get<Session[]>(`/admin/users/${id}/sessions`);
  }

  async revokeAllUserSessions(id: string): Promise<void> {
    await apiClient.delete<void>(`/admin/users/${id}/sessions/all`);
  }

  async getUserActivity(id: string, page: number = 1, limit: number = 20): Promise<UserActivity> {
    return apiClient.get<UserActivity>(`/admin/users/${id}/activity`, { page, limit });
  }

  async exportUserData(id: string): Promise<UserExportData> {
    return apiClient.get<UserExportData>(`/admin/users/${id}/export`);
  }

  async bulkActivate(userIds: string[], reason?: string): Promise<BulkOperationResponse> {
    return apiClient.post<BulkOperationResponse>('/admin/users/bulk/activate', { userIds, reason });
  }

  async bulkDeactivate(userIds: string[], reason?: string): Promise<BulkOperationResponse> {
    return apiClient.post<BulkOperationResponse>('/admin/users/bulk/deactivate', { userIds, reason });
  }

  async logoutAll(): Promise<LogoutAllResponse> {
    return apiClient.post<LogoutAllResponse>('/admin/auth/logout-all');
  }
}

export const userService = UserService.getInstance();