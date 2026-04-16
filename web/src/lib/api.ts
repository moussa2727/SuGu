/**
 * Utilitaires pour la gestion des API et erreurs
 * Correspondance avec ResponseHelper du backend
 */

import { ApiResponse } from "@/src/types/auth.types";

/**
 * Extrait le message d'erreur d'une réponse API
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Une erreur inattendue s'est produite";
}

/**
 * Vérifie si une réponse API est réussie
 */
export function isSuccessResponse<T>(response: ApiResponse<T>): boolean {
  return response.success === true && response.data !== undefined;
}

/**
 * Vérifie si une réponse API est une erreur
 */
export function isErrorResponse<T>(response: ApiResponse<T>): boolean {
  return response.success === false || response.error !== undefined;
}

/**
 * Extrait les données d'une réponse ou retourne null
 */
export function getResponseData<T>(response: ApiResponse<T>): T | null {
  return response.data ?? null;
}

/**
 * Extrait le message d'erreur d'une réponse API
 */
export function getResponseError(response: ApiResponse<unknown>): string {
  return response.error?.message || response.message || "Erreur inconnue";
}

/**
 * Extrait le code d'erreur d'une réponse API
 */
export function getErrorCode(response: ApiResponse<unknown>): string {
  return response.error?.code || "UNKNOWN_ERROR";
}

/**
 * Type de code d'erreur HTTP
 */
export type HttpErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

/**
 * Catégorise un code d'erreur HTTP
 */
export function categorizeError(statusCode: number): HttpErrorCode {
  switch (statusCode) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 422:
      return "VALIDATION_ERROR";
    case 500:
    case 502:
    case 503:
    case 504:
      return "INTERNAL_ERROR";
    default:
      return "UNKNOWN_ERROR";
  }
}

/**
 * Message d'erreur par défaut selon le type
 */
export function getDefaultErrorMessage(code: HttpErrorCode): string {
  const messages: Record<HttpErrorCode, string> = {
    BAD_REQUEST: "Requête invalide",
    UNAUTHORIZED: "Veuillez vous connecter pour continuer",
    FORBIDDEN: "Vous n'avez pas les permissions nécessaires",
    NOT_FOUND: "Ressource non trouvée",
    CONFLICT: "Conflit de données",
    VALIDATION_ERROR: "Veuillez vérifier les données saisies",
    INTERNAL_ERROR: "Erreur serveur, veuillez réessayer plus tard",
    NETWORK_ERROR: "Erreur de connexion, vérifiez votre internet",
    UNKNOWN_ERROR: "Une erreur inattendue s'est produite",
  };
  return messages[code];
}

/**
 * Formate les erreurs de validation Zod pour l'affichage
 */
export function formatValidationErrors(
  errors: Array<{ path: string; message: string }>,
): Record<string, string> {
  return errors.reduce(
    (acc, error) => {
      const field = error.path.split(".").pop() || error.path;
      acc[field] = error.message;
      return acc;
    },
    {} as Record<string, string>,
  );
}

/**
 * Construit les headers d'autorisation
 */
export function buildAuthHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Construit une URL avec query params
 */
export function buildUrl(
  baseUrl: string,
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined>,
): string {
  const url = new URL(endpoint, baseUrl);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }

  return url.toString();
}

/**
 * Parse une erreur de réponse HTTP
 */
export async function parseHttpError(
  response: Response,
): Promise<ApiResponse<unknown>> {
  try {
    const data = await response.json();
    return {
      success: false,
      message: data.message || `Erreur ${response.status}`,
      error: {
        code: data.code || categorizeError(response.status),
        message: data.message || `Erreur ${response.status}`,
        details: data.details,
      },
    };
  } catch {
    return {
      success: false,
      message: `Erreur ${response.status}: ${response.statusText}`,
      error: {
        code: categorizeError(response.status),
        message: response.statusText,
      },
    };
  }
}

/**
 * Wrapper pour les requêtes fetch avec timeout
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 30000,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}
