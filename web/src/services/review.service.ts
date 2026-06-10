// services/review.service.ts (Corrigé)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
import type {
  Review,
  ReviewListResponse,
  CreateReviewData,
  UpdateReviewData,
  ModerateReviewData,
  ReviewQueryParams,
  ProductRatingSummary,
  ToggleLikeResult,
  HasReviewedResult,
} from "@/src/types/review";

class ReviewService {
  private static instance: ReviewService;

  static getInstance(): ReviewService {
    if (!ReviewService.instance) {
      ReviewService.instance = new ReviewService();
    }
    return ReviewService.instance;
  }

  private generateUUID(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private createIdempotencyHeaders(): { "idempotency-key": string } {
    return { "idempotency-key": this.generateUUID() };
  }

  // ==================== CREATE ====================

  async createReview(data: CreateReviewData): Promise<Review> {
    return apiClient.post<Review>(
      "/reviews",
      data,
      undefined,
      this.createIdempotencyHeaders(),
    );
  }

  // ==================== READ ====================

  async getReviews(params?: ReviewQueryParams): Promise<ReviewListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }

    return apiClient.get<ReviewListResponse>("/reviews", queryParams);
  }

  async getMyReviews(
    params?: Omit<ReviewQueryParams, "userId">,
  ): Promise<ReviewListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }

    return apiClient.get<ReviewListResponse>("/reviews/my", queryParams);
  }

  async getProductReviews(
    productId: string,
    params?: Omit<ReviewQueryParams, "productId">,
  ): Promise<ReviewListResponse> {
    const queryParams: Record<
      string,
      string | number | boolean | undefined | null
    > = {};

    if (params) {
      if (params.page !== undefined) queryParams.page = params.page;
      if (params.limit !== undefined) queryParams.limit = params.limit;
      if (params.sortBy) queryParams.sortBy = params.sortBy;
      if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
      if (params.minRating !== undefined)
        queryParams.minRating = params.minRating;
      if (params.maxRating !== undefined)
        queryParams.maxRating = params.maxRating;
      if (params.isVerified !== undefined)
        queryParams.isVerified = params.isVerified;
      if (params.isVisible !== undefined)
        queryParams.isVisible = params.isVisible;
    }

    return apiClient.get<ReviewListResponse>(
      `/reviews/product/${productId}`,
      queryParams,
    );
  }

  async getProductReviewsForManager(
    productId: string,
    params?: ReviewQueryParams,
  ): Promise<ReviewListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }

    return apiClient.get<ReviewListResponse>(
      `/reviews/product/${productId}/manager`,
      queryParams,
    );
  }

  async getReviewById(id: string): Promise<Review> {
    return apiClient.get<Review>(`/reviews/${id}`);
  }

  async getProductRatingSummary(
    productId: string,
  ): Promise<ProductRatingSummary> {
    return apiClient.get<ProductRatingSummary>(
      `/reviews/product/${productId}/summary`,
    );
  }

  async hasReviewed(productId: string): Promise<HasReviewedResult> {
    return apiClient.get<HasReviewedResult>(
      `/reviews/${productId}/has-reviewed`,
    );
  }

  // ==================== UPDATE ====================

  async updateReview(id: string, data: UpdateReviewData): Promise<Review> {
    return apiClient.patch<Review>(
      `/reviews/${id}`,
      data,
      undefined,
      this.createIdempotencyHeaders(),
    );
  }

  async moderateReview(id: string, data: ModerateReviewData): Promise<Review> {
    return apiClient.patch<Review>(
      `/reviews/${id}/moderate`,
      data,
      undefined,
      this.createIdempotencyHeaders(),
    );
  }

  // ==================== DELETE ====================

  async deleteReview(id: string): Promise<void> {
    await apiClient.delete(
      `/reviews/${id}`,
      undefined,
      this.createIdempotencyHeaders(),
    );
  }

  // ==================== LIKES ====================

  async toggleLike(id: string): Promise<ToggleLikeResult> {
    return apiClient.post<ToggleLikeResult>(
      `/reviews/${id}/like`,
      undefined,
      undefined,
      this.createIdempotencyHeaders(),
    );
  }
}

export const reviewService = ReviewService.getInstance();
