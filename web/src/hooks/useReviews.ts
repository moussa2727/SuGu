/**
 * Hook de gestion des avis
 * Intégration avec Zustand store et validation Zod
 */

import { useCallback, useState } from "react";
import { reviewsService } from "@/src/services/reviews.service";
import { useReviewsStore } from "@/src/stores/reviewsStore";
import { useAuthStore } from "@/src/stores/authStore";
import {
  CreateReviewData,
  UpdateReviewData,
  ModerateReviewData,
  ReviewQuery,
  ReviewResponse,
  ReviewListResponse,
  ProductRatingSummary,
  HasReviewedResponse,
} from "@/src/types/reviews.types";
import {
  createReviewSchema,
  updateReviewSchema,
  moderateReviewSchema,
  reviewQuerySchema,
} from "@/src/validators/reviews";
import { ZodError } from "zod";

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError,
): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Hook useReviews
// ============================================================================

export function useReviews() {
  const store = useReviewsStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === "ADMIN";

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Créer un avis - Route: POST /reviews
  // -------------------------------------------------------------------------
  const createReview = useCallback(
    async (data: CreateReviewData): Promise<MutationResult<ReviewResponse>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour laisser un avis" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = createReviewSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de création invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await reviewsService.createReview(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la création");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.addReview(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer tous les avis (Admin) - Route: GET /reviews
  // -------------------------------------------------------------------------
  const fetchAllReviews = useCallback(
    async (
      query?: ReviewQuery,
    ): Promise<MutationResult<ReviewListResponse>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = reviewQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: "Paramètres de requête invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await reviewsService.getAllReviews(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setReviews(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer mes avis - Route: GET /reviews/my-reviews
  // -------------------------------------------------------------------------
  const fetchMyReviews = useCallback(
    async (
      query?: ReviewQuery,
    ): Promise<MutationResult<ReviewListResponse>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour voir vos avis" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = reviewQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: "Paramètres de requête invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await reviewsService.getMyReviews(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setMyReviews(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer un avis par ID - Route: GET /reviews/:id
  // -------------------------------------------------------------------------
  const getReviewById = useCallback(
    async (id: string): Promise<MutationResult<ReviewResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await reviewsService.getReviewById(id);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSelectedReview(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError],
  );

  // -------------------------------------------------------------------------
  // Mettre à jour un avis - Route: PATCH /reviews/:id
  // -------------------------------------------------------------------------
  const updateReview = useCallback(
    async (
      id: string,
      data: UpdateReviewData,
    ): Promise<MutationResult<ReviewResponse>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour modifier un avis" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateReviewSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de mise à jour invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await reviewsService.updateReview(
          id,
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la mise à jour");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateReview(id, response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Supprimer un avis - Route: DELETE /reviews/:id
  // -------------------------------------------------------------------------
  const deleteReview = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour supprimer un avis" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await reviewsService.deleteReview(id);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la suppression");
          return { error: response.error?.message };
        }

        store.removeReview(id);

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer les avis d'un produit - Route: GET /reviews/product/:productId (PUBLIC)
  // -------------------------------------------------------------------------
  const getProductReviews = useCallback(
    async (productId: string): Promise<MutationResult<ReviewResponse[]>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await reviewsService.getProductReviews(productId);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setProductReviews(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer le résumé des notes - Route: GET /reviews/product/:productId/rating (PUBLIC)
  // -------------------------------------------------------------------------
  const getProductRatingSummary = useCallback(
    async (
      productId: string,
    ): Promise<MutationResult<ProductRatingSummary>> => {
      setIsLoading(true);
      clearError();

      try {
        const response =
          await reviewsService.getProductRatingSummary(productId);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError],
  );

  // -------------------------------------------------------------------------
  // Vérifier si déjà évalué - Route: GET /reviews/product/:productId/has-reviewed
  // -------------------------------------------------------------------------
  const hasReviewed = useCallback(
    async (productId: string): Promise<MutationResult<HasReviewedResponse>> => {
      if (!isAuthenticated) {
        return { data: { hasReviewed: false } };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await reviewsService.hasReviewed(productId);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la vérification");
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError],
  );

  // -------------------------------------------------------------------------
  // Modérer un avis (Admin) - Route: PATCH /reviews/:id/moderate
  // -------------------------------------------------------------------------
  const moderateReview = useCallback(
    async (
      id: string,
      data: ModerateReviewData,
    ): Promise<MutationResult<ReviewResponse>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = moderateReviewSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de modération invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await reviewsService.moderateReview(
          id,
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la modération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateReview(id, response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Aimer un avis - Route: POST /reviews/:id/like (PUBLIC)
  // -------------------------------------------------------------------------
  const likeReview = useCallback(
    async (id: string): Promise<MutationResult<ReviewResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await reviewsService.likeReview(id);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors du like");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateReviewLikes(id, response.data.likes);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError],
  );

  return {
    // État du store
    reviews: store.reviews,
    total: store.total,
    page: store.page,
    limit: store.limit,
    totalPages: store.totalPages,
    myReviews: store.myReviews,
    myReviewsTotal: store.myReviewsTotal,
    selectedReview: store.selectedReview,
    productReviews: store.productReviews,

    // État local
    isLoading,
    error,
    isAuthenticated,
    isAdmin,

    // Actions CRUD
    createReview,
    fetchAllReviews,
    fetchMyReviews,
    getReviewById,
    updateReview,
    deleteReview,

    // Product Reviews
    getProductReviews,
    getProductRatingSummary,
    hasReviewed,

    // Admin
    moderateReview,

    // Interaction
    likeReview,

    // Store Actions
    setSelectedReview: store.setSelectedReview,
    clearError,
  };
}
