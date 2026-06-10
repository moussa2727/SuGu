// hooks/useReview.ts
// ============================================================================
import { useCallback, useEffect } from "react";
import { useReviewStore } from "@/src/stores/review.store";
import type {
  CreateReviewData,
  UpdateReviewData,
  ModerateReviewData,
} from "@/src/types/review";
import { useAuth } from "./useAuth";
import { useReviewsWs } from "./useWs";

export interface UseReviewsRealtimeOptions {
  /** S'abonner aux avis d'un produit (room product:{id}) */
  productId?: string;
  /** S'abonner au flux live (admins) */
  live?: boolean;
}

/**
 * Abonnement aux rooms WebSocket /reviews (produit ou flux live).
 * Les événements sont routés vers le store via WsProvider (listeners /reviews).
 */
export function useReviewsRealtime(options: UseReviewsRealtimeOptions = {}) {
  const { productId, live = false } = options;
  const { isConnected, emit } = useReviewsWs();
  const setSubscribedProductId = useReviewStore(
    (s) => s.setSubscribedProductId,
  );
  const setSubscribedLive = useReviewStore((s) => s.setSubscribedLive);

  useEffect(() => {
    if (!isConnected) return;

    if (productId) {
      setSubscribedProductId(productId);
      emit("reviews:subscribe", { productId });
      return () => {
        emit("reviews:unsubscribe", { productId });
        setSubscribedProductId(null);
      };
    }

    if (live) {
      setSubscribedLive(true);
      emit("reviews:subscribe", { type: "live" });
      return () => {
        emit("reviews:unsubscribe", { type: "live" });
        setSubscribedLive(false);
      };
    }
  }, [
    isConnected,
    productId,
    live,
    emit,
    setSubscribedProductId,
    setSubscribedLive,
  ]);
}

export const useReview = () => {
  const { isAuthenticated } = useAuth();
  const {
    reviews,
    myReviews,
    selectedReview,
    ratingSummary,
    companyRating,
    total,
    page,
    limit,
    isLoading,
    error,
    fetchReviews,
    fetchMyReviews,
    fetchProductReviews,
    fetchProductReviewsForManager,
    fetchReviewById,
    fetchRatingSummary,
    createReview,
    updateReview,
    moderateReview,
    deleteReview,
    toggleLike,
    setSelectedReview,
    clearError,
    reset,
  } = useReviewStore();

  const { isConnected } = useReviewsWs();

  useEffect(() => {
    if (isAuthenticated && isConnected) {
      fetchMyReviews();
    }
  }, [isAuthenticated, isConnected, fetchMyReviews]);

  const handleCreateReview = useCallback(
    async (data: CreateReviewData) => createReview(data),
    [createReview],
  );

  const handleUpdateReview = useCallback(
    async (id: string, data: UpdateReviewData) => updateReview(id, data),
    [updateReview],
  );

  const handleModerateReview = useCallback(
    async (id: string, data: ModerateReviewData) => moderateReview(id, data),
    [moderateReview],
  );

  const handleDeleteReview = useCallback(
    async (id: string) => deleteReview(id),
    [deleteReview],
  );

  const handleToggleLike = useCallback(
    async (id: string) => toggleLike(id),
    [toggleLike],
  );

  return {
    reviews,
    myReviews,
    selectedReview,
    ratingSummary,
    companyRating,
    total,
    page,
    limit,
    isLoading,
    error,
    isWsConnected: isConnected,
    fetchReviews,
    fetchMyReviews,
    fetchProductReviews,
    fetchProductReviewsForManager,
    fetchReviewById,
    fetchRatingSummary,
    createReview: handleCreateReview,
    updateReview: handleUpdateReview,
    moderateReview: handleModerateReview,
    deleteReview: handleDeleteReview,
    toggleLike: handleToggleLike,
    setSelectedReview,
    clearError,
    reset,
  };
};
