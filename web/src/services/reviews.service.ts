/**
 * Service de gestion des avis
 * Correspondance stricte avec les endpoints backend
 */

import {
  ReviewResponse,
  ReviewListResponse,
  CreateReviewData,
  UpdateReviewData,
  ModerateReviewData,
  ReviewQuery,
  ProductRatingSummary,
  HasReviewedResponse,
} from "@/src/types/reviews.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class ReviewsService {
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
  // CRUD Operations
  // ============================================================================

  async createReview(
    data: CreateReviewData,
  ): Promise<ApiResponse<ReviewResponse>> {
    return this.httpRequest<ReviewResponse>("/reviews", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getAllReviews(
    query?: ReviewQuery,
  ): Promise<ApiResponse<ReviewListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<ReviewListResponse>(`/reviews?${queryParams}`);
  }

  async getReviewById(id: string): Promise<ApiResponse<ReviewResponse>> {
    return this.httpRequest<ReviewResponse>(`/reviews/${id}`);
  }

  async updateReview(
    id: string,
    data: UpdateReviewData,
  ): Promise<ApiResponse<ReviewResponse>> {
    return this.httpRequest<ReviewResponse>(`/reviews/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteReview(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/reviews/${id}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // User Reviews
  // ============================================================================

  async getMyReviews(
    query?: ReviewQuery,
  ): Promise<ApiResponse<ReviewListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<ReviewListResponse>(
      `/reviews/my-reviews?${queryParams}`,
    );
  }

  // ============================================================================
  // Product Reviews
  // ============================================================================

  async getProductReviews(
    productId: string,
  ): Promise<ApiResponse<ReviewResponse[]>> {
    return this.httpRequest<ReviewResponse[]>(`/reviews/product/${productId}`);
  }

  async getProductRatingSummary(
    productId: string,
  ): Promise<ApiResponse<ProductRatingSummary>> {
    return this.httpRequest<ProductRatingSummary>(
      `/reviews/product/${productId}/rating`,
    );
  }

  async hasReviewed(
    productId: string,
  ): Promise<ApiResponse<HasReviewedResponse>> {
    return this.httpRequest<HasReviewedResponse>(
      `/reviews/product/${productId}/has-reviewed`,
    );
  }

  // ============================================================================
  // Admin / Moderation
  // ============================================================================

  async moderateReview(
    id: string,
    data: ModerateReviewData,
  ): Promise<ApiResponse<ReviewResponse>> {
    return this.httpRequest<ReviewResponse>(`/reviews/${id}/moderate`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Likes - Route publique
  // ============================================================================

  async likeReview(id: string): Promise<ApiResponse<ReviewResponse>> {
    return this.httpRequest<ReviewResponse>(`/reviews/${id}/like`, {
      method: "POST",
    });
  }
}

export const reviewsService = new ReviewsService();
