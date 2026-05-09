// ============================================================================
// STORE - REVIEWS
// ============================================================================
// stores/review.store.ts

import { create } from 'zustand';
import { reviewService } from '@/services/review.service';
import type {
  Review,
  CreateReviewData,
  UpdateReviewData,
  ModerateReviewData,
  ReviewQueryParams,
  ProductRatingSummary,
  ToggleLikeResult,
} from '@/types/review';

interface ReviewStoreState {
  // State
  reviews: Review[];
  myReviews: Review[];
  selectedReview: Review | null;
  ratingSummary: ProductRatingSummary | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;

  // Actions - CRUD
  fetchReviews: (params?: ReviewQueryParams) => Promise<void>;
  fetchMyReviews: (params?: Omit<ReviewQueryParams, 'userId'>) => Promise<void>;
  fetchProductReviews: (productId: string, params?: Omit<ReviewQueryParams, 'productId'>) => Promise<void>;
  fetchProductReviewsForManager: (productId: string, params?: ReviewQueryParams) => Promise<void>;
  fetchReviewById: (id: string) => Promise<Review | null>;
  createReview: (data: CreateReviewData) => Promise<Review | null>;
  updateReview: (id: string, data: UpdateReviewData) => Promise<Review | null>;
  moderateReview: (id: string, data: ModerateReviewData) => Promise<Review | null>;
  deleteReview: (id: string) => Promise<boolean>;
  toggleLike: (id: string) => Promise<ToggleLikeResult | null>;

  // Actions - Summary
  fetchRatingSummary: (productId: string) => Promise<void>;

  // Utils
  setSelectedReview: (review: Review | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  reviews: [],
  myReviews: [],
  selectedReview: null,
  ratingSummary: null,
  total: 0,
  page: 1,
  limit: 10,
  isLoading: false,
  error: null,
};

export const useReviewStore = create<ReviewStoreState>((set, get) => ({
  ...initialState,

  fetchReviews: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await reviewService.getReviews({ ...params, page, limit });
      set({
        reviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  fetchMyReviews: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await reviewService.getMyReviews({ ...params, page, limit });
      set({
        myReviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  fetchProductReviews: async (productId, params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await reviewService.getProductReviews(productId, { ...params, page, limit });
      set({
        reviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  fetchProductReviewsForManager: async (productId, params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await reviewService.getProductReviewsForManager(productId, { ...params, page, limit });
      set({
        reviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  fetchReviewById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.getReviewById(id);
      set({ selectedReview: review, isLoading: false });
      return review;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  fetchRatingSummary: async (productId) => {
    set({ isLoading: true, error: null });
    try {
      const summary = await reviewService.getProductRatingSummary(productId);
      set({ ratingSummary: summary, isLoading: false });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  createReview: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.createReview(data);
      const { reviews, myReviews, total } = get();
      set({
        reviews: [review, ...reviews],
        myReviews: [review, ...myReviews],
        total: total + 1,
        isLoading: false,
      });
      return review;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  updateReview: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.updateReview(id, data);
      const { reviews, myReviews, selectedReview } = get();
      set({
        reviews: reviews.map(r => r.id === id ? review : r),
        myReviews: myReviews.map(r => r.id === id ? review : r),
        selectedReview: selectedReview?.id === id ? review : selectedReview,
        isLoading: false,
      });
      return review;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  moderateReview: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.moderateReview(id, data);
      const { reviews, selectedReview } = get();
      set({
        reviews: reviews.map(r => r.id === id ? review : r),
        selectedReview: selectedReview?.id === id ? review : selectedReview,
        isLoading: false,
      });
      return review;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  deleteReview: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await reviewService.deleteReview(id);
      const { reviews, myReviews, total, selectedReview } = get();
      set({
        reviews: reviews.filter(r => r.id !== id),
        myReviews: myReviews.filter(r => r.id !== id),
        total: total - 1,
        selectedReview: selectedReview?.id === id ? null : selectedReview,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return false;
    }
  },

  toggleLike: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const result = await reviewService.toggleLike(id);
      const { reviews, myReviews, selectedReview } = get();
      const updateLikeCount = (review: Review) =>
        review.id === id ? { ...review, likeCount: result.likeCount } : review;

      set({
        reviews: reviews.map(updateLikeCount),
        myReviews: myReviews.map(updateLikeCount),
        selectedReview: selectedReview?.id === id
          ? { ...selectedReview, likeCount: result.likeCount }
          : selectedReview,
        isLoading: false,
      });
      return result;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  setSelectedReview: (review) => {
    set({ selectedReview: review });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },
}));