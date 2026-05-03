/**
 * Service de gestion des utilisateurs (Admin uniquement)
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse, UpdateRoleData } from '@/src/types/auth.types';
import {
  UserResponseDto,
  UsersListResponseDto,
  CreateUserData,
  UpdateUserData,
  UpdateProfileData,
  AdminUpdateUserData,
  UpdateUserStatusData,
  UserQueryData,
} from '@/src/types/users.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class UsersService {
  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    return authService.httpRequest<T>(endpoint, options);
  }

  // ============================================================================
  // CRUD Operations
  // ============================================================================

  async getAllUsers(
    query?: UserQueryData
  ): Promise<ApiResponse<UsersListResponseDto>> {
    const queryParams = query?.page ? `?page=${query.page}` : '';
    return this.httpRequest<UsersListResponseDto>(
      `/admin/users/all${queryParams}`
    );
  }

  async getUserById(id: string): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}`);
  }

  async createUser(
    data: CreateUserData
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>('/admin/users/create', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateUser(
    id: string,
    data: UpdateUserData
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Profile Management (Admin)
  // ============================================================================

  async updateAdminProfile(
    data: UpdateProfileData
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>('/admin/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // User Status Management
  // ============================================================================

  async updateUserStatus(
    id: string,
    data: UpdateUserStatusData
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async updateUserRole(
    id: string,
    data: UpdateRoleData
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async activateUser(
    id: string,
    reason?: string
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}/activate`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
  }

  async deactivateUser(
    id: string,
    reason?: string,
    logoutUntil?: string
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}/deactivate`, {
      method: 'PATCH',
      body: JSON.stringify({ reason, logoutUntil }),
    });
  }

  async suspendUserTemporarily(
    id: string,
    until: string,
    reason?: string
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/admin/users/${id}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ until, reason }),
    });
  }

  // ============================================================================
  // Statistics
  // ============================================================================

  async getUserStatistics(): Promise<
    ApiResponse<{
      totalUsers: number;
      activeUsers: number;
      inactiveUsers: number;
      adminUsers: number;
      clientUsers: number;
      recentlyCreated: number;
      recentlyActive: number;
    }>
  > {
    return this.httpRequest<{
      totalUsers: number;
      activeUsers: number;
      inactiveUsers: number;
      adminUsers: number;
      clientUsers: number;
      recentlyCreated: number;
      recentlyActive: number;
    }>('/admin/users/statistics');
  }

  // ============================================================================
  // Bulk Operations
  // ============================================================================

  async bulkActivate(
    userIds: string[]
  ): Promise<ApiResponse<{ count: number }>> {
    return this.httpRequest<{ count: number }>('/admin/users/bulk/activate', {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    });
  }

  async bulkDeactivate(
    userIds: string[],
    reason?: string
  ): Promise<ApiResponse<{ count: number }>> {
    return this.httpRequest<{ count: number }>('/admin/users/bulk/deactivate', {
      method: 'POST',
      body: JSON.stringify({ userIds, reason }),
    });
  }

  async bulkDelete(userIds: string[]): Promise<ApiResponse<{ count: number }>> {
    return this.httpRequest<{ count: number }>('/admin/users/bulk/delete', {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    });
  }

  // ============================================================================
  // User Self-Management
  // ============================================================================

  async getMyProfile(): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>('/user/profile');
  }

  async updateMyProfile(
    data: UpdateProfileData
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>('/user/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }
}

export const usersService = new UsersService();
