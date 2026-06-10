// stores/review.store.ts
// ============================================================================
import { reviewService } from "@/src/services/review.service";
import {
  mapWsReviewToReview as toReview,
  type Review,
  type CreateReviewData,
  type UpdateReviewData,
  type ModerateReviewData,
  type ReviewQueryParams,
  type ProductRatingSummary,
  type ToggleLikeResult,
} from "@/src/types/review";
import type {
  WsReviewCreatedPayload,
  WsReviewDeletedPayload,
  WsRatingUpdatedPayload,
  WsCompanyRatingUpdatedPayload,
  WsMyReviewsPayload,
  WsReviewModeratedPayload,
  WsReviewListPayload,
} from "@/src/types/ws.types";
import { create } from "zustand";

interface ReviewStoreState {
  // State
  reviews: Review[];
  myReviews: Review[];
  selectedReview: Review | null;
  ratingSummary: ProductRatingSummary | null;
  companyRating: { averageRating: number; ratedProductCount: number } | null;
  subscribedProductId: string | null;
  subscribedLive: boolean;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;

  // Actions - CRUD
  fetchReviews: (params?: ReviewQueryParams) => Promise<void>;
  fetchMyReviews: (params?: Omit<ReviewQueryParams, "userId">) => Promise<void>;
  fetchProductReviews: (
    productId: string,
    params?: Omit<ReviewQueryParams, "productId">,
  ) => Promise<void>;
  fetchProductReviewsForManager: (
    productId: string,
    params?: ReviewQueryParams,
  ) => Promise<void>;
  fetchReviewById: (id: string) => Promise<Review | null>;
  createReview: (data: CreateReviewData) => Promise<Review | null>;
  updateReview: (id: string, data: UpdateReviewData) => Promise<Review | null>;
  moderateReview: (
    id: string,
    data: ModerateReviewData,
  ) => Promise<Review | null>;
  deleteReview: (id: string) => Promise<boolean>;
  toggleLike: (id: string) => Promise<ToggleLikeResult | null>;

  // Actions - Summary
  fetchRatingSummary: (productId: string) => Promise<void>;

  // Utils
  setSelectedReview: (review: Review | null) => void;
  setSubscribedProductId: (productId: string | null) => void;
  setSubscribedLive: (live: boolean) => void;
  clearError: () => void;
  reset: () => void;

  // WebSocket (appelés par useReview / useReviewsRealtime)
  handleReviewCreated: (payload: WsReviewCreatedPayload) => void;
  handleReviewUpdated: (payload: WsReviewCreatedPayload) => void;
  handleReviewDeleted: (payload: WsReviewDeletedPayload) => void;
  handleRatingUpdated: (payload: WsRatingUpdatedPayload) => void;
  handleCompanyRatingUpdated: (payload: WsCompanyRatingUpdatedPayload) => void;
  handleReviewModerated: (payload: WsReviewModeratedPayload) => void;
  handleMyReviewsFromWs: (payload: WsMyReviewsPayload) => void;
  applyReviewListFromWs: (list: WsReviewListPayload) => void;
}

const initialState = {
  reviews: [],
  myReviews: [],
  selectedReview: null,
  ratingSummary: null,
  companyRating: null,
  subscribedProductId: null,
  subscribedLive: false,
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
      const response = await reviewService.getReviews({
        ...params,
        page,
        limit,
      });
      set({
        reviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchMyReviews: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await reviewService.getMyReviews({
        ...params,
        page,
        limit,
      });
      set({
        myReviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // stores/review.store.ts

  fetchProductReviews: async (productId, params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      // Make sure we're not passing an object as a string
      const response = await reviewService.getProductReviews(productId, {
        ...params,
        page,
        limit,
      });
      set({
        reviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchProductReviewsForManager: async (productId, params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await reviewService.getProductReviewsForManager(
        productId,
        { ...params, page, limit },
      );
      set({
        reviews: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchReviewById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.getReviewById(id);
      set({ selectedReview: review, isLoading: false });
      return review;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  fetchRatingSummary: async (productId) => {
    set({ isLoading: true, error: null });
    try {
      const summary = await reviewService.getProductRatingSummary(productId);
      set({ ratingSummary: summary, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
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
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateReview: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.updateReview(id, data);
      const { reviews, myReviews, selectedReview } = get();
      set({
        reviews: reviews.map((r) => (r.id === id ? review : r)),
        myReviews: myReviews.map((r) => (r.id === id ? review : r)),
        selectedReview: selectedReview?.id === id ? review : selectedReview,
        isLoading: false,
      });
      return review;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  moderateReview: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const review = await reviewService.moderateReview(id, data);
      const { reviews, selectedReview } = get();
      set({
        reviews: reviews.map((r) => (r.id === id ? review : r)),
        selectedReview: selectedReview?.id === id ? review : selectedReview,
        isLoading: false,
      });
      return review;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deleteReview: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await reviewService.deleteReview(id);
      const { reviews, myReviews, total, selectedReview } = get();
      set({
        reviews: reviews.filter((r) => r.id !== id),
        myReviews: myReviews.filter((r) => r.id !== id),
        total: total - 1,
        selectedReview: selectedReview?.id === id ? null : selectedReview,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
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
        selectedReview:
          selectedReview?.id === id
            ? { ...selectedReview, likeCount: result.likeCount }
            : selectedReview,
        isLoading: false,
      });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  setSelectedReview: (review) => {
    set({ selectedReview: review });
  },

  setSubscribedProductId: (productId) => {
    set({ subscribedProductId: productId });
  },

  setSubscribedLive: (live) => {
    set({ subscribedLive: live });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  applyReviewListFromWs: (list) => {
    set({
      reviews: list.data.map(toReview),
      total: list.meta.total,
      page: list.meta.page,
      limit: list.meta.limit,
    });
  },

  handleReviewCreated: (payload) => {
    const review = toReview(payload.review);
    if (!review.isVisible) return;

    const { reviews, total, subscribedProductId, subscribedLive } = get();
    const mayUpdateList =
      (subscribedProductId && subscribedProductId === payload.productId) ||
      (subscribedLive && !subscribedProductId);

    if (!mayUpdateList) return;
    if (reviews.some((r) => r.id === review.id)) return;

    set({
      reviews: [review, ...reviews],
      total: total + 1,
    });
  },

  handleReviewUpdated: (payload) => {
    const review = toReview(payload.review);
    const {
      reviews,
      myReviews,
      selectedReview,
      subscribedProductId,
      subscribedLive,
    } = get();
    const merge = (list: Review[]) =>
      list.map((r) => (r.id === review.id ? { ...r, ...review } : r));

    const mayUpdateList =
      (subscribedProductId && subscribedProductId === payload.productId) ||
      (subscribedLive && !subscribedProductId);

    set({
      reviews: mayUpdateList ? merge(reviews) : reviews,
      myReviews: merge(myReviews),
      selectedReview:
        selectedReview?.id === review.id
          ? { ...selectedReview, ...review }
          : selectedReview,
    });
  },

  handleReviewDeleted: (payload) => {
    const {
      reviews,
      myReviews,
      total,
      selectedReview,
      subscribedProductId,
      subscribedLive,
    } = get();
    const mayUpdateList =
      (subscribedProductId && subscribedProductId === payload.productId) ||
      (subscribedLive && !subscribedProductId);

    set({
      reviews: mayUpdateList
        ? reviews.filter((r) => r.id !== payload.reviewId)
        : reviews,
      myReviews: myReviews.filter((r) => r.id !== payload.reviewId),
      total: mayUpdateList ? Math.max(0, total - 1) : total,
      selectedReview:
        selectedReview?.id === payload.reviewId ? null : selectedReview,
    });
  },

  handleRatingUpdated: (payload) => {
    const { ratingSummary } = get();
    if (ratingSummary?.productId !== payload.productId) return;

    set({
      ratingSummary: {
        ...ratingSummary,
        averageRating: payload.averageRating,
        totalReviews: payload.reviewCount,
      },
    });
  },

  handleCompanyRatingUpdated: (payload) => {
    set({
      companyRating: {
        averageRating: payload.averageRating,
        ratedProductCount: payload.ratedProductCount,
      },
    });
  },

  handleReviewModerated: (payload) => {
    const { reviews, selectedReview } = get();
    const patch = (r: Review) =>
      r.id === payload.reviewId ? { ...r, isVisible: payload.isVisible } : r;

    set({
      reviews: reviews
        .map(patch)
        .filter((r) => r.isVisible || r.id !== payload.reviewId),
      selectedReview:
        selectedReview?.id === payload.reviewId
          ? { ...selectedReview, isVisible: payload.isVisible }
          : selectedReview,
    });
  },

  handleMyReviewsFromWs: (payload) => {
    const list = payload.reviews;
    if (!list?.data) return;
    set({
      myReviews: list.data.map(toReview),
      total: list.meta.total,
      page: list.meta.page,
      limit: list.meta.limit,
    });
  },
}));
