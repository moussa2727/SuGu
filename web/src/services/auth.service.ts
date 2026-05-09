// ============================================================================
// SERVICE AUTHENTIFICATION
// ============================================================================
// services/auth.service.ts

import { apiClient } from '@/lib/api-client';
import type {
  LoginCredentials,
  LoginResponse,
  RegisterData,
  ChangePasswordData,
  ForgotPasswordData,
  ResetPasswordData,
  RefreshTokenResponse,
  ApiResponse,
  User,
  Session,
  UserActivity,
} from '@/types/auth';
import type { UpdateProfileFormData } from '@/validators/user.validator';

class AuthService {
  private static instance: AuthService;
  private refreshPromise: Promise<RefreshTokenResponse> | null = null;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  }

  async register(data: RegisterData): Promise<ApiResponse<{ user: User }>> {
    const response = await apiClient.post<ApiResponse<{ user: User }>>('/auth/register', data);
    return response.data;
  }

  async refreshToken(): Promise<RefreshTokenResponse> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = apiClient.post<RefreshTokenResponse>('/auth/refresh', {})
      .then(response => response.data)
      .finally(() => {
        this.refreshPromise = null;
      });

    return this.refreshPromise;
  }

  async logout(refreshToken?: string): Promise<ApiResponse> {
    const response = await apiClient.post<ApiResponse>('/auth/logout', { refresh_token: refreshToken });
    return response.data;
  }

  async forgotPassword(data: ForgotPasswordData): Promise<ApiResponse> {
    const response = await apiClient.post<ApiResponse>('/auth/forgot-password', data);
    return response.data;
  }

  async resetPassword(data: ResetPasswordData): Promise<ApiResponse> {
    const response = await apiClient.post<ApiResponse>('/auth/reset-password', data);
    return response.data;
  }

  async changePassword(data: ChangePasswordData): Promise<ApiResponse> {
    const response = await apiClient.post<ApiResponse>('/auth/change-password', data);
    return response.data;
  }

  async getProfile(): Promise<User> {
    const response = await apiClient.get<User>('/user/profile');
    return response.data;
  }

  async updateProfile(data: UpdateProfileFormData): Promise<User> {
    const response = await apiClient.patch<User>('/user/profile', data);
    return response.data;
  }

  async deleteAccount(): Promise<void> {
    await apiClient.delete('/user/account');
  }

  async getMySessions(): Promise<Session[]> {
    const response = await apiClient.get<Session[]>('/user/sessions');
    return response.data;
  }

  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/user/sessions/${sessionId}`);
  }

  async revokeAllOtherSessions(): Promise<void> {
    await apiClient.delete('/user/sessions/all');
  }

  async getMyActivity(page: number = 1, limit: number = 20): Promise<UserActivity> {
    const response = await apiClient.get<UserActivity>('/user/activity', {
      params: { page, limit },
    });
    return response.data;
  }

  async checkEmailAvailability(email: string): Promise<boolean> {
    const response = await apiClient.post<{ available: boolean }>('/auth/check-email', { email });
    return response.data.available;
  }

  async checkPhoneAvailability(phone: string): Promise<boolean> {
    const response = await apiClient.post<{ available: boolean }>('/auth/check-phone', { phone });
    return response.data.available;
  }

  async logoutAll(): Promise<{ message: string; sessionsTerminated: number }> {
    const response = await apiClient.post<{ message: string; sessionsTerminated: number }>('/admin/auth/logout-all');
    return response.data;
  }
}

export const authService = AuthService.getInstance();