/**
 * Service de gestion des utilisateurs (Admin uniquement)
 * Correspondance stricte avec les endpoints backend
 */

import { ApiResponse } from "@/src/types/auth.types";
import { UserResponseDto, UsersListResponseDto } from "@/src/types/users.types";
import {
  CreateUserData,
  UpdateUserData,
  AdminUpdateUserData,
  UpdateUserStatusData,
  UserQueryData,
} from "@/src/types/users.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class UsersService {
  private getAuthHeaders() {
    const token = authService.getToken();
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    // L'API_BASE_URL contient déjà /api/v1, donc on ajoute juste l'endpoint
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        credentials: "include",
        headers: this.getAuthHeaders(),
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data.message || data.error || `Erreur ${response.status}`,
            code: response.status.toString(),
            details: data,
          },
        };
      }

      return {
        success: true,
        data: data.data ?? data,
        message: data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: "Erreur de connexion au serveur",
          code: "NETWORK_ERROR",
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // CRUD Operations (Admin only)
  // ============================================================================

  async getAllUsers(
    query?: UserQueryData,
  ): Promise<ApiResponse<UsersListResponseDto>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<UsersListResponseDto>(`/users?${queryParams}`);
  }

  async getUserById(id: string): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/users/${id}`);
  }

  async createUser(
    data: CreateUserData,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>("/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateUser(
    id: string,
    data: UpdateUserData,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteUser(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/users/${id}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Admin Update Operations (AdminUpdateUserDto)
  // ============================================================================

  async adminUpdateUser(
    id: string,
    data: AdminUpdateUserData,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/users/${id}/admin`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Status Management
  // ============================================================================

  async updateUserStatus(
    id: string,
    data: UpdateUserStatusData,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.httpRequest<UserResponseDto>(`/users/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async activateUser(
    id: string,
    reason?: string,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.updateUserStatus(id, {
      isActive: true,
      reason,
    });
  }

  async deactivateUser(
    id: string,
    reason?: string,
    logoutUntil?: string,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.updateUserStatus(id, {
      isActive: false,
      reason,
      logoutUntil,
    });
  }

  async suspendUserTemporarily(
    id: string,
    until: Date,
    reason?: string,
  ): Promise<ApiResponse<UserResponseDto>> {
    return this.deactivateUser(id, reason, until.toISOString());
  }

  // ============================================================================
  // Statistics
  // ============================================================================

  async getUserStatistics(): Promise<
    ApiResponse<{
      total: number;
      active: number;
      inactive: number;
      byRole: Record<string, number>;
    }>
  > {
    return this.httpRequest("/users/statistics");
  }

  async getUserActivity(userId: string): Promise<
    ApiResponse<{
      activities: Array<{
        id: string;
        action: string;
        createdAt: string;
        metadata?: Record<string, unknown>;
      }>;
      total: number;
    }>
  > {
    return this.httpRequest(`/users/${userId}/activity`);
  }

  async getUserSessions(userId: string): Promise<
    ApiResponse<{
      sessions: Array<{
        id: string;
        isActive: boolean;
        lastActivity: string;
        ipAddress: string | null;
        deviceInfo: {
          browser: string;
          os: string;
          device: string;
        } | null;
      }>;
      total: number;
    }>
  > {
    return this.httpRequest(`/users/${userId}/sessions`);
  }

  // ============================================================================
  // Bulk Operations
  // ============================================================================

  async bulkActivate(
    userIds: string[],
  ): Promise<ApiResponse<{ modified: number }>> {
    return this.httpRequest("/users/bulk/activate", {
      method: "POST",
      body: JSON.stringify({ userIds }),
    });
  }

  async bulkDeactivate(
    userIds: string[],
    reason?: string,
  ): Promise<ApiResponse<{ modified: number }>> {
    return this.httpRequest("/users/bulk/deactivate", {
      method: "POST",
      body: JSON.stringify({ userIds, reason }),
    });
  }

  async bulkDelete(
    userIds: string[],
  ): Promise<ApiResponse<{ deleted: number }>> {
    return this.httpRequest("/users/bulk/delete", {
      method: "POST",
      body: JSON.stringify({ userIds }),
    });
  }
}

export const usersService = new UsersService();
