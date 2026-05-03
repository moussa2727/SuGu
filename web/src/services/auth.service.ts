/**
 * Service d'authentification avec stratégie Cookie-first + fallback LocalStorage
 * Correspondance stricte avec les endpoints backend
 */
import {
  LoginCredentials,
  RegisterApiData,
  ForgotPasswordData,
  ResetPasswordData,
  ChangePasswordData,
  ApiResponse,
  User,
  LoginResponseDto,
  RefreshTokenResponseDto,
  TokenPayload,
} from '@/src/types/auth.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// ============================================================================
// COOKIE UTILITIES - Priorité absolue
// ============================================================================

class CookieStorage {
  static set(name: string, value: string, days?: number) {
    if (typeof document === 'undefined') return false;

    try {
      const expires = days
        ? `; expires=${new Date(Date.now() + days * 864e5).toUTCString()}`
        : '';
      const secure = window.location.protocol === 'https:' ? '; secure' : '';
      const sameSite = '; samesite=strict';

      document.cookie = `${name}=${encodeURIComponent(value)}${expires}; path=/${secure}${sameSite}`;
      return true;
    } catch {
      return false;
    }
  }

  static get(name: string): string | null {
    if (typeof document === 'undefined') return null;

    try {
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const [cookieName, cookieValue] = cookie.trim().split('=');
        if (cookieName === name) {
          return decodeURIComponent(cookieValue);
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  static remove(name: string) {
    if (typeof document === 'undefined') return;

    try {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    } catch {
      // Ignore
    }
  }

  static isAvailable(): boolean {
    return typeof document !== 'undefined' && navigator.cookieEnabled;
  }
}

// ============================================================================
// FALLBACK STORAGE (LocalStorage/SessionStorage)
// ============================================================================

class FallbackStorage {
  private useLocalStorage: boolean = true;

  setUseLocalStorage(use: boolean) {
    this.useLocalStorage = use;
  }

  private getStorage(): Storage {
    return this.useLocalStorage ? localStorage : sessionStorage;
  }

  set(name: string, value: string): boolean {
    if (typeof window === 'undefined') return false;

    try {
      this.getStorage().setItem(name, value);
      return true;
    } catch {
      return false;
    }
  }

  get(name: string): string | null {
    if (typeof window === 'undefined') return null;

    try {
      // Try localStorage first, then sessionStorage
      return localStorage.getItem(name) || sessionStorage.getItem(name);
    } catch {
      return null;
    }
  }

  remove(name: string) {
    if (typeof window === 'undefined') return;

    try {
      localStorage.removeItem(name);
      sessionStorage.removeItem(name);
    } catch {
      // Ignore
    }
  }
}

// ============================================================================
// HYBRID TOKEN STORAGE - Cookie first, fallback LocalStorage
// ============================================================================

class HybridTokenStorage {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly REMEMBER_ME_KEY = 'remember_me';
  private fallback = new FallbackStorage();

  setTokens(
    token: string,
    refreshToken: string,
    rememberMe: boolean = false
  ): boolean {
    // Essayer d'abord les cookies
    if (CookieStorage.isAvailable()) {
      const tokenDays = rememberMe ? 30 : undefined;
      const refreshDays = rememberMe ? 30 : 7;

      const tokenSuccess = CookieStorage.set(this.TOKEN_KEY, token, tokenDays);
      const refreshSuccess = CookieStorage.set(
        this.REFRESH_TOKEN_KEY,
        refreshToken,
        refreshDays
      );

      if (tokenSuccess && refreshSuccess) {
        // Marquer que les tokens sont en cookies
        CookieStorage.set(this.REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');

        // Nettoyer le fallback au cas où
        this.fallback.remove(this.TOKEN_KEY);
        this.fallback.remove(this.REFRESH_TOKEN_KEY);
        return true;
      }
    }

    // Fallback sur LocalStorage/SessionStorage
    this.fallback.setUseLocalStorage(rememberMe);
    const tokenSuccess = this.fallback.set(this.TOKEN_KEY, token);
    const refreshSuccess = this.fallback.set(
      this.REFRESH_TOKEN_KEY,
      refreshToken
    );

    if (tokenSuccess && refreshSuccess) {
      this.fallback.set(this.REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');
    }

    return tokenSuccess && refreshSuccess;
  }

  getTokens(): {
    token: string | null;
    refreshToken: string | null;
    source: 'cookie' | 'fallback';
  } {
    // Priorité aux cookies
    const cookieToken = CookieStorage.get(this.TOKEN_KEY);
    const cookieRefresh = CookieStorage.get(this.REFRESH_TOKEN_KEY);

    if (cookieToken && cookieRefresh) {
      return {
        token: cookieToken,
        refreshToken: cookieRefresh,
        source: 'cookie',
      };
    }

    // Fallback
    return {
      token: this.fallback.get(this.TOKEN_KEY),
      refreshToken: this.fallback.get(this.REFRESH_TOKEN_KEY),
      source: 'fallback',
    };
  }

  clearTokens() {
    CookieStorage.remove(this.TOKEN_KEY);
    CookieStorage.remove(this.REFRESH_TOKEN_KEY);
    CookieStorage.remove(this.REMEMBER_ME_KEY);

    this.fallback.remove(this.TOKEN_KEY);
    this.fallback.remove(this.REFRESH_TOKEN_KEY);
    this.fallback.remove(this.REMEMBER_ME_KEY);
  }

  isRememberMe(): boolean {
    return (
      CookieStorage.get(this.REMEMBER_ME_KEY) === 'true' ||
      this.fallback.get(this.REMEMBER_ME_KEY) === 'true'
    );
  }
}

// ============================================================================
// AUTH SERVICE
// ============================================================================

class AuthService {
  private storage = new HybridTokenStorage();
  private tokenCache: string | null = null;

  constructor() {
    // Pre-fetch tokens for performance
    const { token } = this.storage.getTokens();
    this.tokenCache = token;
  }

  // -------------------------------------------------------------------------
  // HTTP Client
  // -------------------------------------------------------------------------

  async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const { token } = this.getTokens();

    // Liste des endpoints publics qui ne nécessitent pas de token
    const publicEndpoints = [
      // Auth
      '/auth/login',
      '/auth/register',
      '/auth/forgot-password',
      '/auth/reset-password',
      // Produits (public pour les clients)
      '/products',
      '/products/export/csv',
      // Catégories
      '/categories',
      '/categories/tree',
      // Tags
      '/tags',
      // Analytics
      '/analytics/sales',
      // Contact
      '/contacts',
    ];

    // Vérifier si l'endpoint commence par un endpoint public
    const isPublicEndpoint = publicEndpoints.some(
      ep =>
        endpoint === ep ||
        endpoint.startsWith(ep + '?') ||
        endpoint.startsWith(ep + '/') ||
        endpoint.match(
          new RegExp(
            `^${ep.replace(/\//g, '\\/').replace(/\*/g, '.*')}(/|$|\\?|#)`
          )
        )
    );

    // Si aucun token n'est disponible et que l'endpoint n'est pas public,
    // on retourne une erreur mais sans redirection forcée
    // (laissez l'UI gérer l'affichage approprié)
    if (!token && !isPublicEndpoint) {
      console.log('🔑 Aucun token disponible pour un endpoint protégé');
      return {
        success: false,
        error: {
          message: 'Aucune session active. Veuillez vous reconnecter.',
          code: 'NO_SESSION',
        },
      };
    }

    const config: RequestInit = {
      credentials: 'include', // Important pour les cookies HTTP-only
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    // L'API_BASE_URL
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, config);

      // Gérer le rafraîchissement automatique du token
      if (response.status === 401 && token) {
        const refreshed = await this.refreshToken();
        if (refreshed.success && refreshed.data) {
          // Retry avec le nouveau token
          return this.httpRequest<T>(endpoint, options);
        } else {
          // Forcer la déconnexion si le refresh échoue
          this.clearTokens();
          this.tokenCache = null;
          // Rediriger vers la page de connexion
          if (typeof window !== 'undefined') {
            window.location.href = '/auth/connexion';
          }
          return {
            success: false,
            error: {
              message: 'Session expirée. Veuillez vous reconnecter.',
              code: 'SESSION_EXPIRED',
            },
          };
        }
      }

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
          message: 'Erreur de connexion au serveur',
          code: 'NETWORK_ERROR',
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // -------------------------------------------------------------------------
  // Token Management
  // -------------------------------------------------------------------------

  getTokens() {
    const tokens = this.storage.getTokens();
    this.tokenCache = tokens.token;
    return tokens;
  }

  getToken(): string | null {
    if (this.tokenCache) return this.tokenCache;
    const { token } = this.getTokens();
    return token;
  }

  clearTokens() {
    this.tokenCache = null;
    this.storage.clearTokens();
  }

  // -------------------------------------------------------------------------
  // Authentication Endpoints
  // -------------------------------------------------------------------------

  async login(
    credentials: LoginCredentials
  ): Promise<ApiResponse<LoginResponseDto>> {
    const response = await this.httpRequest<LoginResponseDto>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    if (response.success && response.data) {
      const { access_token, refresh_token, remember_me } = response.data;
      this.storage.setTokens(access_token, refresh_token || '', remember_me);
      this.tokenCache = access_token;
    }

    return response;
  }

  async register(
    data: RegisterApiData
  ): Promise<ApiResponse<LoginResponseDto>> {
    const response = await this.httpRequest<LoginResponseDto>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );

    if (response.success && response.data) {
      const { access_token, refresh_token } = response.data;
      this.storage.setTokens(access_token, refresh_token || '', true);
      this.tokenCache = access_token;
    }

    return response;
  }

  async logout(allDevices?: boolean): Promise<ApiResponse<void>> {
    const { refreshToken } = this.getTokens();

    const response = await this.httpRequest<void>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({
        allDevices,
        refresh_token: refreshToken,
      }),
    });

    this.clearTokens();
    return response;
  }

  async logoutAll(): Promise<ApiResponse<void>> {
    const response = await this.httpRequest<void>('/admin/auth/logout-all', {
      method: 'POST',
    });

    return response;
  }

  async refreshToken(): Promise<ApiResponse<RefreshTokenResponseDto>> {
    const { refreshToken } = this.getTokens();

    if (!refreshToken) {
      return {
        success: false,
        error: {
          message: 'Token de rafraîchissement non disponible',
          code: 'NO_REFRESH_TOKEN',
        },
      };
    }

    const response = await this.httpRequest<RefreshTokenResponseDto>(
      '/auth/refresh',
      {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      }
    );

    if (response.success && response.data) {
      const { access_token, refresh_token: newRefreshToken } = response.data;
      this.storage.setTokens(access_token, newRefreshToken || '', true);
      this.tokenCache = access_token;
    }

    return response;
  }

  // -------------------------------------------------------------------------
  // Password Management
  // -------------------------------------------------------------------------

  async forgotPassword(data: ForgotPasswordData): Promise<ApiResponse<void>> {
    return this.httpRequest<void>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async resetPassword(data: ResetPasswordData): Promise<ApiResponse<void>> {
    return this.httpRequest<void>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async changePassword(data: ChangePasswordData): Promise<ApiResponse<void>> {
    return this.httpRequest<void>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // -------------------------------------------------------------------------
  // Profile (User Self)
  // -------------------------------------------------------------------------

  async getProfile(): Promise<ApiResponse<User>> {
    return this.httpRequest<User>('/user/profile');
  }

  // Update profile for regular users (UpdateUserDto)
  async updateProfile(data: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    password?: string;
  }): Promise<ApiResponse<User>> {
    return this.httpRequest<User>('/user/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // -------------------------------------------------------------------------
  // Token Verification (côté client uniquement)
  // -------------------------------------------------------------------------

  isTokenValid(): boolean {
    const token = this.getToken();
    return token !== null && !this.isTokenExpired();
  }

  isConnected(): boolean {
    const { token, refreshToken } = this.getTokens();
    return !!(token || refreshToken);
  }

  // -------------------------------------------------------------------------
  // Utility
  // -------------------------------------------------------------------------

  decodeToken(): TokenPayload | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload) as TokenPayload;
    } catch {
      return null;
    }
  }

  isTokenExpired(): boolean {
    const decoded = this.decodeToken();
    if (!decoded || !decoded.exp) return true;
    return decoded.exp * 1000 < Date.now();
  }

  getTokenRemainingTime(): number {
    const decoded = this.decodeToken();
    if (!decoded || !decoded.exp) return 0;
    return Math.max(0, decoded.exp * 1000 - Date.now());
  }
}

export const authService = new AuthService();
