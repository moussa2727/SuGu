// ============================================================================
// HOOK - REVIEWS
// ============================================================================
// hooks/useReview.ts

import { useReviewStore } from '@/stores/review.store';
import { useCallback } from 'react';
import type {
  CreateReviewData,
  UpdateReviewData,
  ModerateReviewData,
} from '@/types/review';

export const useReview = () => {
  const {
    reviews,
    myReviews,
    selectedReview,
    ratingSummary,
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

  const handleCreateReview = useCallback(async (data: CreateReviewData) => {
    return await createReview(data);
  }, [createReview]);

  const handleUpdateReview = useCallback(async (id: string, data: UpdateReviewData) => {
    return await updateReview(id, data);
  }, [updateReview]);

  const handleModerateReview = useCallback(async (id: string, data: ModerateReviewData) => {
    return await moderateReview(id, data);
  }, [moderateReview]);

  const handleDeleteReview = useCallback(async (id: string) => {
    return await deleteReview(id);
  }, [deleteReview]);

  const handleToggleLike = useCallback(async (id: string) => {
    return await toggleLike(id);
  }, [toggleLike]);

  return {
    // State
    reviews,
    myReviews,
    selectedReview,
    ratingSummary,
    total,
    page,
    limit,
    isLoading,
    error,
    // Actions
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