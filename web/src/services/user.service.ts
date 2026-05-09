// services/user.service.ts
// ============================================================================
// SERVICE UTILISATEURS (ADMIN)
// ============================================================================

import { apiClient } from '@/lib/api-client';
import type {
  User,
  UsersListResponse,
  UserStats,
  UserQueryParams,
  AdminUpdateUserData,
  UpdateUserStatusData,
  UpdateRoleData,
  Session,
  UserActivity,
  UserExportData,
  UserSearchResult,
} from '@/types/auth';

class UserService {
  private static instance: UserService;

  static getInstance(): UserService {
    if (!UserService.instance) {
      UserService.instance = new UserService();
    }
    return UserService.instance;
  }

  // ==========================================================================
  // CRUD UTILISATEURS (ADMIN)
  // ==========================================================================

  async createUser(data: AdminUpdateUserData & { password: string }): Promise<User> {
    const response = await apiClient.post<User>('/admin/users', data);
    return response.data;
  }

  async getAllUsers(params: UserQueryParams = {}): Promise<UsersListResponse> {
    const queryParams: Record<string, unknown> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams[key] = value;
      }
    });
    
    const response = await apiClient.get<UsersListResponse>('/admin/users', { params: queryParams });
    
    // ✅ Vérifier la structure de la réponse
    console.log('getAllUsers response:', response);
    
    // L'apiClient retourne déjà { data: ... } grâce à son interceptor
    // response.data devrait être directement le UsersListResponse
    const data = response.data;
    
    // Si data n'a pas la bonne structure, l'adapter
    if (data && !Array.isArray(data) && 'data' in data) {
      return data as UsersListResponse;
    }
    
    // Fallback si la structure est différente
    if (Array.isArray(data)) {
      return {
        data,
        total: data.length,
        page: params.page || 1,
        limit: params.limit || 10,
      };
    }
    
    return {
      data: [],
      total: 0,
      page: params.page || 1,
      limit: params.limit || 10,
    };
  }

  async getUserById(id: string): Promise<User> {
    const response = await apiClient.get<User>(`/admin/users/${id}`);
    return response.data;
  }

  async getUserByEmail(email: string): Promise<User> {
    const response = await apiClient.get<User>(`/admin/users/email/${encodeURIComponent(email)}`);
    return response.data;
  }

  async updateUser(id: string, data: AdminUpdateUserData): Promise<User> {
    const response = await apiClient.patch<User>(`/admin/users/${id}`, data);
    return response.data;
  }

  async updateAdminProfile(data: { firstName?: string; lastName?: string; phone?: string; password?: string }): Promise<User> {
    const response = await apiClient.patch<User>('/admin/profile', data);
    return response.data;
  }

  async updateUserStatus(id: string, data: UpdateUserStatusData): Promise<User> {
    const response = await apiClient.patch<User>(`/admin/users/${id}/status`, data);
    return response.data;
  }

  async updateUserRole(id: string, data: UpdateRoleData): Promise<User> {
    const response = await apiClient.patch<User>(`/admin/users/${id}/role`, data);
    return response.data;
  }

  async suspendUser(id: string, until: string, reason: string): Promise<User> {
    const response = await apiClient.post<User>(`/admin/users/${id}/suspend`, { until, reason });
    return response.data;
  }

  async unsuspendUser(id: string): Promise<User> {
    const response = await apiClient.post<User>(`/admin/users/${id}/unsuspend`);
    return response.data;
  }

  async deleteUser(id: string): Promise<void> {
    await apiClient.delete(`/admin/users/${id}`);
  }

  // ==========================================================================
  // STATISTIQUES ET RECHERCHE
  // ==========================================================================

  async getStatistics(): Promise<UserStats> {
    const response = await apiClient.get<UserStats>('/admin/users/statistics');
    return response.data;
  }

  async searchUsers(query: string, limit: number = 10): Promise<UserSearchResult[]> {
    const response = await apiClient.get<UserSearchResult[]>('/admin/users/search', {
      params: { q: query, limit },
    });
    return response.data;
  }

  async exportUsersToCsv(): Promise<Blob> {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/export/csv`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) {
      throw new Error("Erreur lors de l'export");
    }
    return response.blob();
  }

  // ==========================================================================
  // GESTION DES SESSIONS
  // ==========================================================================

  async getUserSessions(id: string): Promise<Session[]> {
    const response = await apiClient.get<Session[]>(`/admin/users/${id}/sessions`);
    return response.data;
  }

  async revokeAllUserSessions(id: string): Promise<void> {
    await apiClient.delete(`/admin/users/${id}/sessions/all`);
  }

  // ==========================================================================
  // ACTIVITÉ ET EXPORT RGPD
  // ==========================================================================

  async getUserActivity(id: string, page: number = 1, limit: number = 20): Promise<UserActivity> {
    const response = await apiClient.get<UserActivity>(`/admin/users/${id}/activity`, {
      params: { page, limit },
    });
    return response.data;
  }

  async exportUserData(id: string): Promise<UserExportData> {
    const response = await apiClient.get<UserExportData>(`/admin/users/${id}/export`);
    return response.data;
  }

  // ==========================================================================
  // OPÉRATIONS MASSIVES
  // ==========================================================================

  async bulkActivate(userIds: string[], reason?: string): Promise<{ count: number; message: string }> {
    const response = await apiClient.post<{ count: number; message: string }>('/admin/users/bulk/activate', {
      userIds,
      reason,
    });
    return response.data;
  }

  async bulkDeactivate(userIds: string[], reason?: string): Promise<{ count: number; message: string }> {
    const response = await apiClient.post<{ count: number; message: string }>('/admin/users/bulk/deactivate', {
      userIds,
      reason,
    });
    return response.data;
  }
}

export const userService = UserService.getInstance();