/**
 * Types pour les avis
 */

export interface Review {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerified: boolean;
  isVisible: boolean;
  likes: number;
  createdAt: string;
  updatedAt: string;
  userFirstName?: string;
  userLastName?: string;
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

export interface ReviewQuery {
  page?: number;
  limit?: number;
  productId?: string;
  userId?: string;
  minRating?: number;
  isVerified?: boolean;
  isVisible?: boolean;
}

export interface ReviewResponse {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  title?: string;
  comment?: string;
  isVerified: boolean;
  isVisible: boolean;
  likes: number;
  createdAt: string;
  updatedAt: string;
  userFirstName?: string;
  userLastName?: string;
}

export interface ReviewListResponse {
  data: ReviewResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductRatingSummary {
  productId: string;
  averageRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
}

export interface HasReviewedResponse {
  hasReviewed: boolean;
  reviewId?: string;
}
