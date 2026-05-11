// services/review.service.ts (Corrigé)
// ============================================================================

import { apiClient } from '@/lib/api-client';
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
} from '@/types/review';

class ReviewService {
  private static instance: ReviewService;

  static getInstance(): ReviewService {
    if (!ReviewService.instance) {
      ReviewService.instance = new ReviewService();
    }
    return ReviewService.instance;
  }

  private generateUUID(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // ==================== CREATE ====================

  async createReview(data: CreateReviewData): Promise<Review> {
    const idempotencyKey = this.generateUUID();
    // ✅ Utiliser fetch directement pour les headers personnalisés
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'idempotency-key': idempotencyKey,
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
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
    
    const response = await apiClient.get<ReviewListResponse>('/reviews', { params: queryParams });
    return response.data;
  }

  async getMyReviews(params?: Omit<ReviewQueryParams, 'userId'>): Promise<ReviewListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    
    const response = await apiClient.get<ReviewListResponse>('/reviews/my', { params: queryParams });
    return response.data;
  }

  async getProductReviews(productId: string, params?: Omit<ReviewQueryParams, 'productId'>): Promise<ReviewListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    
    const response = await apiClient.get<ReviewListResponse>(`/reviews/product/${productId}`, { params: queryParams });
    return response.data;
  }

  async getProductReviewsForManager(productId: string, params?: ReviewQueryParams): Promise<ReviewListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    
    const response = await apiClient.get<ReviewListResponse>(`/reviews/product/${productId}/manager`, { params: queryParams });
    return response.data;
  }

  async getReviewById(id: string): Promise<Review> {
    const response = await apiClient.get<Review>(`/reviews/${id}`);
    return response.data;
  }

  async getProductRatingSummary(productId: string): Promise<ProductRatingSummary> {
    const response = await apiClient.get<ProductRatingSummary>(`/reviews/product/${productId}/summary`);
    return response.data;
  }

  async hasReviewed(productId: string): Promise<HasReviewedResult> {
    const response = await apiClient.get<HasReviewedResult>(`/reviews/${productId}/has-reviewed`);
    return response.data;
  }

  // ==================== UPDATE ====================

  async updateReview(id: string, data: UpdateReviewData): Promise<Review> {
    const response = await apiClient.patch<Review>(`/reviews/${id}`, data);
    return response.data;
  }

  async moderateReview(id: string, data: ModerateReviewData): Promise<Review> {
    const idempotencyKey = this.generateUUID();
    // ✅ Utiliser fetch directement pour les headers personnalisés
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/reviews/${id}/moderate`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'idempotency-key': idempotencyKey,
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // ==================== DELETE ====================

  async deleteReview(id: string): Promise<void> {
    await apiClient.delete(`/reviews/${id}`);
  }

  // ==================== LIKES ====================

  async toggleLike(id: string): Promise<ToggleLikeResult> {
    const response = await apiClient.post<ToggleLikeResult>(`/reviews/${id}/like`);
    return response.data;
  }
}

export const reviewService = ReviewService.getInstance();