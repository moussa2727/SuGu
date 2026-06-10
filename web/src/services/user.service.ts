// services/user.service.ts
import { apiClient } from "@/src/lib/api-client";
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
} from "@/src/types/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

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

  // ── Admin routes ───────────────────────────────────────────────────────────

  async createUser(data: CreateUserData): Promise<User> {
    return apiClient.post<User>("/admin/users", data);
  }

  async getAllUsers(params: UserQueryParams = {}): Promise<UsersListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params.page !== undefined) queryParams.page = params.page;
    if (params.limit !== undefined) queryParams.limit = params.limit;
    if (params.role !== undefined) queryParams.role = params.role;
    if (params.isActive !== undefined) queryParams.isActive = params.isActive;
    if (params.search !== undefined) queryParams.search = params.search;
    if (params.sortBy !== undefined) queryParams.sortBy = params.sortBy;
    if (params.sortOrder !== undefined)
      queryParams.sortOrder = params.sortOrder;
    return apiClient.get<UsersListResponse>("/admin/users", {
      params: queryParams,
    });
  }

  async getStatistics(): Promise<UserStats> {
    return apiClient.get<UserStats>("/admin/users/statistics");
  }

  async searchUsers(
    query: string,
    limit: number = 10,
  ): Promise<UserSearchResult[]> {
    // FIX : le controller attend le paramètre "q" (pas "query")
    return apiClient.get<UserSearchResult[]>("/admin/users/search", {
      params: { q: query, limit },
    });
  }

  async exportUsersToCsv(): Promise<Blob> {
    const response = await fetch(`${API_BASE_URL}/admin/users/export/csv`, {
      method: "GET",
      credentials: "include",
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        (error as { message?: string }).message ??
          "Erreur lors de l'export CSV",
      );
    }
    return response.blob();
  }

  async getUserById(id: string): Promise<User> {
    return apiClient.get<User>(`/admin/users/${id}`);
  }

  async getUserByEmail(email: string): Promise<User> {
    return apiClient.get<User>(
      `/admin/users/email/${encodeURIComponent(email)}`,
    );
  }

  async updateUser(id: string, data: AdminUpdateUserData): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${id}`, data);
  }

  async updateAdminProfile(data: UpdateAdminProfileData): Promise<User> {
    if (data.avatar) {
      const formData = new FormData();
      if (data.firstName) formData.append("firstName", data.firstName);
      if (data.lastName) formData.append("lastName", data.lastName);
      if (data.phone) formData.append("phone", data.phone);
      if (data.password) formData.append("password", data.password);
      formData.append("avatar", data.avatar);

      const response = await fetch(`${API_BASE_URL}/admin/profile`, {
        method: "PATCH",
        credentials: "include",
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(
          (error as { message?: string }).message ??
            "Erreur lors de la mise à jour du profil",
        );
      }
      return response.json() as Promise<User>;
    }

    const { avatar: _avatar, ...jsonData } = data;
    return apiClient.patch<User>("/admin/profile", jsonData);
  }

  async updateUserStatus(
    id: string,
    data: UpdateUserStatusData,
  ): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${id}/status`, data);
  }

  async updateUserRole(id: string, data: UpdateRoleData): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${id}/role`, data);
  }

  async suspendUser(id: string, until: string, reason: string): Promise<User> {
    // FIX : le controller attend { until, reason } dans le body (pas un DTO encapsulé)
    return apiClient.post<User>(`/admin/users/${id}/suspend`, {
      until,
      reason,
    });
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

  // FIX : le controller utilise DELETE /admin/users/:id/sessions/all (pas /all seul)
  async revokeAllUserSessions(id: string): Promise<void> {
    await apiClient.delete<void>(`/admin/users/${id}/sessions/all`);
  }

  async getUserActivity(
    id: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<UserActivity> {
    return apiClient.get<UserActivity>(`/admin/users/${id}/activity`, {
      params: { page, limit },
    });
  }

  async exportUserData(id: string): Promise<UserExportData> {
    return apiClient.get<UserExportData>(`/admin/users/${id}/export`);
  }

  async bulkActivate(
    userIds: string[],
    reason?: string,
  ): Promise<BulkOperationResponse> {
    // FIX : BulkUserOperationDto attend { userIds, reason? } — cohérent
    return apiClient.post<BulkOperationResponse>("/admin/users/bulk/activate", {
      userIds,
      reason,
    });
  }

  async bulkDeactivate(
    userIds: string[],
    reason?: string,
  ): Promise<BulkOperationResponse> {
    return apiClient.post<BulkOperationResponse>(
      "/admin/users/bulk/deactivate",
      { userIds, reason },
    );
  }

  // ── User routes (non-admin) ────────────────────────────────────────────────

  async getMyProfile(): Promise<User> {
    return apiClient.get<User>("/user/profile");
  }

  async updateMyProfile(data: Partial<UpdateAdminProfileData>): Promise<User> {
    if (data.avatar) {
      const formData = new FormData();
      if (data.firstName) formData.append("firstName", data.firstName);
      if (data.lastName) formData.append("lastName", data.lastName);
      if (data.phone) formData.append("phone", data.phone);
      if (data.password) formData.append("password", data.password);
      formData.append("avatar", data.avatar);

      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: "PATCH",
        credentials: "include",
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(
          (error as { message?: string }).message ??
            "Erreur lors de la mise à jour du profil",
        );
      }
      return response.json() as Promise<User>;
    }

    const { avatar: _avatar, ...jsonData } = data;
    return apiClient.patch<User>("/user/profile", jsonData);
  }

  // FIX : le controller attend { oldPassword, newPassword }
  // mais expose les champs via @Body('oldPassword') / @Body('newPassword')
  // → on aligne les clés sur ce que le controller déstructure
  async changeMyPassword(data: {
    oldPassword: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    return apiClient.patch<{ message: string }>("/user/password", data);
  }

  async deleteMyAccount(): Promise<{ message: string }> {
    // FIX : DELETE /user/account retourne HTTP 204 (void), pas { message }
    // On cast le retour pour éviter une erreur si apiClient renvoie undefined sur 204.
    await apiClient.delete<void>("/user/account");
    return { message: "Compte supprimé avec succès" };
  }

  async getMySessions(): Promise<Session[]> {
    return apiClient.get<Session[]>("/user/sessions");
  }

  async revokeMySession(sessionId: string): Promise<void> {
    // FIX : DELETE /user/sessions/:sessionId retourne HTTP 204 (void)
    await apiClient.delete<void>(`/user/sessions/${sessionId}`);
  }

  async revokeAllMySessions(): Promise<void> {
    // FIX : DELETE /user/sessions/all retourne HTTP 204 (void)
    await apiClient.delete<void>("/user/sessions/all");
  }

  async getMyActivity(
    page: number = 1,
    limit: number = 20,
  ): Promise<UserActivity> {
    return apiClient.get<UserActivity>("/user/activity", {
      params: { page, limit },
    });
  }
}

export const userService = UserService.getInstance();
