// types/review.ts
// ============================================================================
import type { WsReview } from "@/src/types/ws.types";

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
  createdAt: string;
  updatedAt: string;
  userFirstName?: string;
  userLastName?: string;
  /** Relation user (mirror ReviewWithRelations backend) */
  user?: {
    firstName: string | null;
    lastName: string | null;
  } | null;
  product?: {
    id: string;
    name: string;
    managerProfileId: string;
  } | null;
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
  sortBy?: "createdAt" | "rating" | "likeCount";
  sortOrder?: "asc" | "desc";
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

/** Convertit un avis WebSocket (ReviewWithRelations) en Review applicatif */
export function mapWsReviewToReview(ws: WsReview): Review {
  return {
    id: ws.id,
    userId: ws.userId,
    productId: ws.productId,
    rating: ws.rating,
    title: ws.title ?? "",
    comment: ws.comment ?? "",
    isVerified: ws.isVerified,
    isVisible: ws.isVisible,
    likeCount: ws.likeCount,
    createdAt: ws.createdAt,
    updatedAt: ws.updatedAt,
    userFirstName: ws.user?.firstName ?? undefined,
    userLastName: ws.user?.lastName ?? undefined,
    user: ws.user ?? null,
    product: ws.product ?? undefined,
  };
}
