// lib/api-client.ts

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_BASE_URL) {
  throw new Error('NEXT_PUBLIC_API_URL is not defined in environment variables');
}

interface ApiClientConfig {
  baseURL: string;
  timeout: number;
}

class ApiClient {
  private baseURL: string;
  private timeout: number;
  private isRefreshing = false;
  private refreshSubscribers: ((token: string) => void)[] = [];
  private refreshPromise: Promise<string> | null = null;

  constructor(config: ApiClientConfig) {
    this.baseURL = config.baseURL;
    this.timeout = config.timeout;
  }

  private onRefreshed(token: string): void {
    this.refreshSubscribers.forEach((callback) => callback(token));
    this.refreshSubscribers = [];
  }

  private async refreshToken(): Promise<string> {
    // If a refresh is already in progress, return its promise
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${this.baseURL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
          throw new Error('Refresh token failed');
        }

        const data = await response.json() as { access_token: string };
        const newToken = data.access_token;

        try {
          const { useAuthStore } = await import('@/stores/auth.store');
          const { onTokenRefreshed } = await import('@/websocket/core/ws-auth-bridge');
          useAuthStore.getState().setAccessToken(newToken);
          onTokenRefreshed(newToken);
        } catch {
          // Non-fatal
        }

        return newToken;
      } catch (error) {
        if (typeof window !== 'undefined') {
          window.location.href = '/auth/connexion';
        }
        throw new Error('Session expiree');
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private buildUrl(url: string): string {
    let base = this.baseURL;
    if (base.endsWith('/')) base = base.slice(0, -1);

    let path = url;
    if (path.startsWith('/')) path = path.slice(1);

    return `${base}/${path}`;
  }

  private async request<T>(
    method: string,
    url: string,
    options?: RequestInit & { params?: Record<string, unknown> },
    retryCount = 0,
  ): Promise<{ data: T; response: Response }> {
    const fullUrlStr = this.buildUrl(url);
    const fullUrl = new URL(fullUrlStr);

    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          fullUrl.searchParams.append(key, String(value));
        }
      });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    const makeRequest = async (): Promise<Response> =>
      fetch(fullUrl.toString(), {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        credentials: 'include',
        signal: controller.signal,
        body: options?.body,
      });

    try {
      let response = await makeRequest();

      // Handle 401 and retry with refresh token (only once)
      if (response.status === 401 && retryCount === 0 && !url.includes('/auth/refresh')) {
        try {
          // Wait for token refresh (this will queue multiple requests)
          const newToken = await this.refreshToken();
          
          // Retry the original request with the new token
          // The cookie will be sent automatically, but we also set the header
          const retryResponse = await fetch(fullUrl.toString(), {
            method,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${newToken}`,
              ...options?.headers,
            },
            credentials: 'include',
            signal: controller.signal,
            body: options?.body,
          });

          clearTimeout(timeoutId);

          if (!retryResponse.ok) {
            const errorData = await retryResponse.json().catch(() => ({})) as { message?: string };
            throw new Error(errorData.message || `HTTP ${retryResponse.status}`);
          }

          if (retryResponse.status === 204) {
            return { data: {} as T, response: retryResponse };
          }

          const data = await retryResponse.json() as T & { data?: T; statusCode?: number };

          if (data && 'data' in data && 'statusCode' in data) {
            return { data: data.data as T, response: retryResponse };
          }

          return { data, response: retryResponse };
        } catch (refreshError) {
          clearTimeout(timeoutId);
          throw refreshError;
        }
      }

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({})) as { message?: string };
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      if (response.status === 204) {
        return { data: {} as T, response };
      }

      const data = await response.json() as T & { data?: T; statusCode?: number };

      if (data && 'data' in data && 'statusCode' in data) {
        return { data: data.data as T, response };
      }

      return { data, response };
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('La requete a expire');
      }
      throw error;
    }
  }

  async get<T>(
    url: string,
    options?: { params?: Record<string, unknown> },
  ): Promise<{ data: T }> {
    const result = await this.request<T>('GET', url, options);
    return { data: result.data };
  }

  async post<T>(
    url: string,
    data?: unknown,
    options?: {
      params?: Record<string, unknown>;
      headers?: Record<string, string>;
    },
  ): Promise<{ data: T }> {
    const result = await this.request<T>('POST', url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    return { data: result.data };
  }

  async patch<T>(
    url: string,
    data?: unknown,
    options?: { params?: Record<string, unknown> },
  ): Promise<{ data: T }> {
    const result = await this.request<T>('PATCH', url, {
      ...options,
      body: data ? JSON.stringify(data) : undefined,
    });
    return { data: result.data };
  }

  async delete<T>(
    url: string,
    options?: { params?: Record<string, unknown> },
  ): Promise<{ data: T }> {
    const result = await this.request<T>('DELETE', url, options);
    return { data: result.data };
  }

  async put<T>(
    url: string,
    data?: unknown,
    options?: { params?: Record<string, unknown> },
  ): Promise<{ data: T }> {
    const result = await this.request<T>('PUT', url, {
      ...options,
      body: data ? JSON.stringify(data) : undefined,
    });
    return { data: result.data };
  }

  async getBlob(
    url: string,
    options?: { params?: Record<string, unknown> },
  ): Promise<Blob> {
    const fullUrlStr = this.buildUrl(url);
    const fullUrl = new URL(fullUrlStr);

    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          fullUrl.searchParams.append(key, String(value));
        }
      });
    }

    const response = await fetch(fullUrl.toString(), {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.blob();
  }
}

export const apiClient = new ApiClient({
  baseURL: API_BASE_URL,
  timeout: 30000,
});