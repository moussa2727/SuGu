// ============================================================================
// SERVICE - REVIEWS
// ============================================================================
// services/review.service.ts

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

  // ==================== CREATE ====================

  async createReview(data: CreateReviewData): Promise<Review> {
    const response = await apiClient.post<Review>('/reviews', data);
    return response.data;
  }

  // ==================== READ ====================

  async getReviews(params?: ReviewQueryParams): Promise<ReviewListResponse> {
    // Convertir ReviewQueryParams en Record<string, unknown> pour apiClient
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
    // Convertir les paramètres en Record<string, unknown> pour apiClient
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
    // Convertir les paramètres en Record<string, unknown> pour apiClient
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
    // Convertir ReviewQueryParams en Record<string, unknown> pour apiClient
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
    const response = await apiClient.patch<Review>(`/reviews/${id}/moderate`, data);
    return response.data;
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