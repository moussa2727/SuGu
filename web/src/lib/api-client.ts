// lib/api-client.ts

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not defined");
}

interface QueuedRequest {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  config: {
    method: string;
    path: string;
    options?: {
      params?: Record<string, unknown>;
      body?: unknown;
      headers?: HeadersInit;
    };
  };
}

class ApiClient {
  private baseURL: string;
  private timeout: number;
  private isRefreshing = false;
  private refreshSubscribers: ((token: string | null) => void)[] = [];
  private refreshPromise: Promise<string | null> | null = null;
  private requestQueue: QueuedRequest[] = [];

  constructor(config: { baseURL: string; timeout: number }) {
    this.baseURL = config.baseURL.replace(/\/$/, "");
    this.timeout = config.timeout;
  }

  private onRefreshed(token: string | null): void {
    this.refreshSubscribers.forEach((callback) => callback(token));
    this.refreshSubscribers = [];
  }

  private async processQueue(): Promise<void> {
    if (this.requestQueue.length === 0) return;

    try {
      await this.refreshPromise;
      const queue = [...this.requestQueue];
      this.requestQueue = [];

      for (const request of queue) {
        try {
          const result = await this.executeRequest(
            request.config.method,
            request.config.path,
            request.config.options,
            true,
          );
          request.resolve(result);
        } catch (error) {
          request.reject(error);
        }
      }
    } catch {
      const queue = [...this.requestQueue];
      this.requestQueue = [];
      queue.forEach((request) => request.reject(new Error("Session expirée")));
    }
  }

  async refreshToken(): Promise<string | null> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${this.baseURL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) throw new Error("Refresh token failed");

        const data = await response
          .json()
          .catch(() => ({}) as Record<string, unknown>);
        const newToken =
          ((data as Record<string, unknown>).access_token as
            | string
            | undefined) ?? null;

        if (typeof window !== "undefined") {
          const { useAuthStore } = await import("@/src/stores/auth.store");
          const { onTokenRefreshed } =
            await import("@/src/websocket/core/ws-auth-bridge");

          if (
            data &&
            typeof (data as Record<string, unknown>).user === "object"
          ) {
            useAuthStore.getState().setUser((data as any).user);
          }
          if (
            typeof (data as Record<string, unknown>).remember_me === "boolean"
          ) {
            useAuthStore
              .getState()
              .setRememberMe(
                (data as Record<string, unknown>).remember_me as boolean,
              );
          }
          if (newToken) {
            useAuthStore.getState().setAccessToken(newToken);
            onTokenRefreshed(newToken);
          }
        }

        this.onRefreshed(newToken);
        return newToken;
      } catch (error) {
        if (typeof window !== "undefined") {
          const { useAuthStore } = await import("@/src/stores/auth.store");
          const { onLogout } =
            await import("@/src/websocket/core/ws-auth-bridge");

          useAuthStore.getState().reset();
          onLogout();
          window.location.href = "/connexion";
        }
        throw new Error("Session expirée");
      } finally {
        this.refreshPromise = null;
        this.isRefreshing = false;
      }
    })();

    return this.refreshPromise;
  }

  private async executeRequest<T>(
    method: string,
    path: string,
    options?: {
      params?: Record<string, unknown>;
      body?: unknown;
      headers?: HeadersInit;
    },
    skipRefresh = false,
    retryCount = 0,
  ): Promise<T> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${this.baseURL}${normalizedPath}`);

    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url.toString(), {
        method,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
        credentials: "include",
        signal: controller.signal,
        body: options?.body ? JSON.stringify(options.body) : undefined,
      });

      clearTimeout(timeoutId);

      if (
        response.status === 401 &&
        !skipRefresh &&
        !path.includes("/auth/refresh")
      ) {
        return new Promise((resolve, reject) => {
          this.requestQueue.push({
            resolve: resolve as (value: unknown) => void,
            reject,
            config: { method, path, options },
          });

          if (!this.isRefreshing) {
            this.isRefreshing = true;
            this.refreshToken()
              .finally(() => {
                this.isRefreshing = false;
                this.processQueue();
              })
              .catch(() => {
                this.isRefreshing = false;
              });
          }
        }) as Promise<T>;
      }

      const shouldRetry =
        retryCount < 3 &&
        response.status >= 500 &&
        ![501, 505].includes(response.status);

      if (shouldRetry) {
        clearTimeout(timeoutId);
        const delay = Math.pow(2, retryCount) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.executeRequest(
          method,
          path,
          options,
          skipRefresh,
          retryCount + 1,
        );
      }

      if (!response.ok) {
        const error = await response
          .json()
          .catch(() => ({ message: `HTTP ${response.status}` }));
        throw new Error(error.message || `HTTP ${response.status}`);
      }

      if (response.status === 204) {
        return {} as T;
      }

      const json = await response.json().catch(() => null);

      // Si le serveur utilise l'interceptor TransformInterceptor qui emballe
      // les réponses dans { statusCode, message, data, ... }, retourner
      // directement le champ `data` quand il existe.
      if (
        json &&
        typeof json === "object" &&
        "data" in (json as Record<string, unknown>)
      ) {
        // @ts-ignore - on fait confiance à la réponse typée en amont
        return (json as Record<string, unknown>).data as T;
      }

      return json as T;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("La requête a expiré");
      }
      throw error;
    }
  }

  clearQueue(): void {
    const queue = [...this.requestQueue];
    this.requestQueue = [];
    queue.forEach((request) => request.reject(new Error("Requête annulée")));
  }

  private isOptionsObject(
    value:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit }
      | undefined,
  ): value is { params?: Record<string, unknown>; headers?: HeadersInit } {
    return (
      value !== undefined &&
      value !== null &&
      typeof value === "object" &&
      ("params" in value || "headers" in value)
    );
  }

  private normalizeParams(
    paramsOrOptions?:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit },
    headers?: HeadersInit,
  ): { params?: Record<string, unknown>; headers?: HeadersInit } {
    if (!paramsOrOptions) {
      return { headers };
    }

    if (this.isOptionsObject(paramsOrOptions)) {
      return {
        params: paramsOrOptions.params,
        headers: paramsOrOptions.headers ?? headers,
      };
    }

    return {
      params: paramsOrOptions,
      headers,
    };
  }

  get<T>(
    path: string,
    paramsOrOptions?:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit },
    headers?: HeadersInit,
  ): Promise<T> {
    return this.executeRequest<T>(
      "GET",
      path,
      this.normalizeParams(paramsOrOptions, headers),
    );
  }

  post<T>(
    path: string,
    body?: unknown,
    paramsOrOptions?:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit },
    headers?: HeadersInit,
  ): Promise<T> {
    return this.executeRequest<T>("POST", path, {
      body,
      ...this.normalizeParams(paramsOrOptions, headers),
    });
  }

  patch<T>(
    path: string,
    body?: unknown,
    paramsOrOptions?:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit },
    headers?: HeadersInit,
  ): Promise<T> {
    return this.executeRequest<T>("PATCH", path, {
      body,
      ...this.normalizeParams(paramsOrOptions, headers),
    });
  }

  delete<T>(
    path: string,
    paramsOrOptions?:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit },
    headers?: HeadersInit,
  ): Promise<T> {
    return this.executeRequest<T>(
      "DELETE",
      path,
      this.normalizeParams(paramsOrOptions, headers),
    );
  }

  put<T>(
    path: string,
    body?: unknown,
    paramsOrOptions?:
      | Record<string, unknown>
      | { params?: Record<string, unknown>; headers?: HeadersInit },
    headers?: HeadersInit,
  ): Promise<T> {
    return this.executeRequest<T>("PUT", path, {
      body,
      ...this.normalizeParams(paramsOrOptions, headers),
    });
  }
}

export const apiClient = new ApiClient({
  baseURL: API_BASE_URL,
  timeout: 30000,
});
