// ============================================================================
// TYPES - REVIEWS
// ============================================================================
// types/review.ts

export interface Review {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  title: string;
  comment: string;
  isVerified: boolean;
  isVisible: boolean;
  likeCount: number;
  createdAt: Date;
  updatedAt: Date;
  userFirstName?: string;
  userLastName?: string;
}

export interface ReviewListResponse {
  data: Review[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateReviewData {
  productId: string;
  rating: number;
  title?: string;
  comment?: string;
}

export interface UpdateReviewData {
  rating?: number;
  title?: string;
  comment?: string;
}

export interface ModerateReviewData {
  isVisible?: boolean;
  isVerified?: boolean;
}

export interface ReviewQueryParams {
  page?: number;
  limit?: number;
  productId?: string;
  userId?: string;
  minRating?: number;
  maxRating?: number;
  isVerified?: boolean;
  isVisible?: boolean;
  sortBy?: 'createdAt' | 'rating' | 'likeCount';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductRatingSummary {
  productId: string;
  averageRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
}

export interface ToggleLikeResult {
  liked: boolean;
  likeCount: number;
}

export interface HasReviewedResult {
  hasReviewed: boolean;
}