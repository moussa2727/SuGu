// services/auth.service.ts

import { apiClient } from '@/lib/api-client';
import type {
  LoginCredentials,
  LoginResponse,
  RegisterData,
  ChangePasswordData,
  ForgotPasswordData,
  ResetPasswordData,
  User,
  Session,
  UserActivity,
} from '@/types/auth';

class AuthService {
  private static instance: AuthService;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post<{ data: LoginResponse }>('/auth/login', credentials);
    return response.data;
  }

  async register(data: RegisterData): Promise<{ user: User }> {
    const response = await apiClient.post<{ user: User }>('/auth/register', data);
    return response;
  }

  async refreshToken(): Promise<{ access_token: string }> {
    return apiClient.post<{ access_token: string }>('/auth/refresh', {});
  }

  async logout(): Promise<void> {
    await apiClient.post<void>('/auth/logout', {});
  }

  async forgotPassword(data: ForgotPasswordData): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>('/auth/forgot-password', data);
  }

  async resetPassword(data: ResetPasswordData): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>('/auth/reset-password', data);
  }

  async changePassword(data: ChangePasswordData): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>('/auth/change-password', data);
  }

  async checkEmailAvailability(email: string): Promise<boolean> {
    const response = await apiClient.post<{ available: boolean }>('/auth/check-email', { email });
    return response.available;
  }

  async checkPhoneAvailability(phone: string): Promise<boolean> {
    const response = await apiClient.post<{ available: boolean }>('/auth/check-phone', { phone });
    return response.available;
  }

  async getProfile(): Promise<User> {
    return apiClient.get<User>('/user/profile');
  }

  async updateProfile(data: Partial<RegisterData>): Promise<User> {
    return apiClient.patch<User>('/user/profile', data);
  }

  async deleteAccount(): Promise<void> {
    await apiClient.delete<void>('/user/account');
  }

  async getMySessions(): Promise<Session[]> {
    return apiClient.get<Session[]>('/user/sessions');
  }

  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete<void>(`/user/sessions/${sessionId}`);
  }

  async revokeAllOtherSessions(): Promise<void> {
    await apiClient.delete<void>('/user/sessions/all');
  }

  async getMyActivity(page: number = 1, limit: number = 20): Promise<UserActivity> {
    return apiClient.get<UserActivity>('/user/activity', { page, limit });
  }
}

export const authService = AuthService.getInstance();