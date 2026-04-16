/**
 * Hook de gestion des paiements
 * Intégration avec Zustand store et validation Zod
 */

import { useCallback, useState } from "react";
import { paymentsService } from "@/src/services/payments.service";
import { usePaymentsStore } from "@/src/stores/paymentsStore";
import { useAuthStore } from "@/src/stores/authStore";
import {
  CreatePaymentData,
  UpdatePaymentData,
  UpdatePaymentStatusData,
  PaymentQuery,
  PaymentResponse,
  PaymentListResponse,
} from "@/src/types/payments.types";
import {
  createPaymentSchema,
  updatePaymentSchema,
  updatePaymentStatusSchema,
} from "@/src/validators/payments";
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
// Hook usePayments
// ============================================================================

export function usePayments() {
  const store = usePaymentsStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === "ADMIN";
  const isManager = user?.role === "MANAGER";
  const canCreatePayment = isAdmin || isManager;
  const canManagePayments = isAdmin;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Créer un paiement - Route: POST /payments (ADMIN/MANAGER)
  // -------------------------------------------------------------------------
  const createPayment = useCallback(
    async (
      data: CreatePaymentData,
    ): Promise<MutationResult<PaymentResponse>> => {
      if (!canCreatePayment) {
        return { error: "Accès réservé aux administrateurs et gestionnaires" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = createPaymentSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de création invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await paymentsService.createPayment(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la création");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.addPayment(response.data);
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
    [canCreatePayment, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer tous les paiements - Route: GET /payments (auth)
  // -------------------------------------------------------------------------
  const fetchAllPayments = useCallback(
    async (
      query?: PaymentQuery,
    ): Promise<MutationResult<PaymentListResponse>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour voir les paiements" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await paymentsService.getAllPayments(query);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setPayments(response.data);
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
  // Récupérer un paiement par ID - Route: GET /payments/:id (auth)
  // -------------------------------------------------------------------------
  const getPaymentById = useCallback(
    async (id: string): Promise<MutationResult<PaymentResponse>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour voir un paiement" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await paymentsService.getPaymentById(id);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSelectedPayment(response.data);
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
  // Mettre à jour un paiement - Route: PATCH /payments/:id (ADMIN)
  // -------------------------------------------------------------------------
  const updatePayment = useCallback(
    async (
      id: string,
      data: UpdatePaymentData,
    ): Promise<MutationResult<PaymentResponse>> => {
      if (!canManagePayments) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updatePaymentSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de mise à jour invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await paymentsService.updatePayment(
          id,
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la mise à jour");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updatePayment(id, response.data);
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
    [canManagePayments, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Mettre à jour le statut - Route: PATCH /payments/:id/status (ADMIN)
  // -------------------------------------------------------------------------
  const updatePaymentStatus = useCallback(
    async (
      id: string,
      data: UpdatePaymentStatusData,
    ): Promise<MutationResult<PaymentResponse>> => {
      if (!canManagePayments) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updatePaymentStatusSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de statut invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await paymentsService.updatePaymentStatus(
          id,
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la mise à jour");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updatePayment(id, response.data);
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
    [canManagePayments, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Supprimer un paiement - Route: DELETE /payments/:id (ADMIN)
  // -------------------------------------------------------------------------
  const deletePayment = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!canManagePayments) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await paymentsService.deletePayment(id);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la suppression");
          return { error: response.error?.message };
        }

        store.removePayment(id);

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManagePayments, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer les paiements d'une commande - Route: GET /orders/:orderId/payments (auth)
  // -------------------------------------------------------------------------
  const getOrderPayments = useCallback(
    async (orderId: string): Promise<MutationResult<PaymentResponse[]>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté pour voir les paiements" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await paymentsService.getOrderPayments(orderId);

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
    [isAuthenticated, clearError],
  );

  return {
    // État du store
    payments: store.payments,
    total: store.total,
    page: store.page,
    limit: store.limit,
    totalPages: store.totalPages,
    selectedPayment: store.selectedPayment,

    // État local
    isLoading,
    error,
    isAuthenticated,
    isAdmin,
    isManager,
    canCreatePayment,
    canManagePayments,

    // Actions CRUD
    createPayment,
    fetchAllPayments,
    getPaymentById,
    updatePayment,
    updatePaymentStatus,
    deletePayment,

    // Order Payments
    getOrderPayments,

    // Store Actions
    setSelectedPayment: store.setSelectedPayment,
    clearError,
  };
}
