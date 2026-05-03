/**
 * Hook de gestion des commandes
 * Intégration avec Zustand store et validation Zod
 */
import { useCallback, useState } from 'react';
import { ordersService } from '@/src/services/orders.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useOrdersStore } from '@/src/stores/ordersStore';
import {
  CreateOrderData,
  UpdateOrderData,
  UpdateOrderStatusData,
  UpdatePaymentStatusData,
  OrderQuery,
  OrderResponse,
  OrderListResponse,
  OrderHistory,
  PaymentResponse,
  OrderStatus,
} from '@/src/types/orders.types';
import {
  createOrderSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
  updateOrderPaymentStatusSchema,
  orderQuerySchema,
} from '@/src/validators/orders';
import { ZodError } from 'zod';

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Hook useOrders
// ============================================================================

export function useOrders() {
  const store = useOrdersStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canManageOrders = isAdmin || isManager;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Créer une commande
  // -------------------------------------------------------------------------
  const createOrder = useCallback(
    async (data: CreateOrderData): Promise<MutationResult<OrderResponse>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté pour créer une commande' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = createOrderSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de création invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await ordersService.createOrder(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la création');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.addOrder(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer toutes les commandes
  // -------------------------------------------------------------------------
  const fetchOrders = useCallback(
    async (query?: OrderQuery): Promise<MutationResult<OrderListResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const validationResult = orderQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await ordersService.getAllOrders(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setOrders(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer une commande par ID
  // -------------------------------------------------------------------------
  const getOrder = useCallback(
    async (id: string): Promise<MutationResult<OrderResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await ordersService.getOrderById(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSelectedOrder(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour une commande
  // -------------------------------------------------------------------------
  const updateOrder = useCallback(
    async (
      id: string,
      data: UpdateOrderData
    ): Promise<MutationResult<OrderResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateOrderSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de mise à jour invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await ordersService.updateOrder(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateOrder(id, response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Supprimer une commande
  // -------------------------------------------------------------------------
  const deleteOrder = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await ordersService.deleteOrder(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        store.removeOrder(id);

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour le statut de commande
  // -------------------------------------------------------------------------
  const updateOrderStatus = useCallback(
    async (
      id: string,
      data: UpdateOrderStatusData
    ): Promise<MutationResult<OrderResponse>> => {
      if (!canManageOrders) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateOrderStatusSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de statut invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await ordersService.updateOrderStatus(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du statut'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateOrderStatus(id, data.orderStatus);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageOrders, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour le statut de paiement
  // -------------------------------------------------------------------------
  const updatePaymentStatus = useCallback(
    async (
      id: string,
      data: UpdatePaymentStatusData
    ): Promise<MutationResult<OrderResponse>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateOrderPaymentStatusSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de statut de paiement invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await ordersService.updatePaymentStatus(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la mise à jour du paiement'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateOrder(id, { paymentStatus: data.paymentStatus });
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Order History & Payments
  // -------------------------------------------------------------------------
  const getOrderHistory = useCallback(
    async (orderId: string): Promise<MutationResult<OrderHistory[]>> => {
      setIsLoading(true);
      clearError();

      try {
        // L'historique est inclus dans getOrderById
        const response = await ordersService.getOrderById(orderId);

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de la récupération de l'historique"
          );
          return { error: response.error?.message };
        }

        return {
          data:
            (response.data?.history || []).map(item => ({
              id: item.id,
              orderId: orderId,
              status: item.status,
              description: item.description,
              createdAt: item.createdAt,
            })) || [],
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
  );

  const getOrderPayments = useCallback(
    async (orderId: string): Promise<MutationResult<PaymentResponse[]>> => {
      setIsLoading(true);
      clearError();

      try {
        // Les paiements sont inclus dans getOrderById
        const response = await ordersService.getOrderById(orderId);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des paiements'
          );
          return { error: response.error?.message };
        }

        // Pas de propriété payments dans OrderResponse, retourner un tableau vide
        return { data: [] };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
  );

  // -------------------------------------------------------------------------
  // Admin/Manager Routes
  // -------------------------------------------------------------------------
  const getOrdersByClient = useCallback(
    async (
      clientId: string,
      query?: OrderQuery
    ): Promise<MutationResult<OrderListResponse>> => {
      if (!canManageOrders) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        // Utiliser getAllOrders avec clientId filter
        const response = await ordersService.getAllOrders({
          ...query,
          clientId,
        });

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des commandes'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageOrders, clearError]
  );

  const getOrdersByStatus = useCallback(
    async (
      status: OrderStatus,
      query?: OrderQuery
    ): Promise<MutationResult<OrderListResponse>> => {
      if (!canManageOrders) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        // Utiliser getAllOrders avec status filter
        const response = await ordersService.getAllOrders({
          ...query,
          orderStatus: status,
        });

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des commandes'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageOrders, clearError]
  );

  return {
    // État du store
    orders: store.orders,
    total: store.total,
    page: store.page,
    limit: store.limit,
    totalPages: store.totalPages,
    myOrders: store.myOrders,
    myOrdersTotal: store.myOrdersTotal,
    selectedOrder: store.selectedOrder,
    statistics: store.statistics,

    // État local
    isLoading,
    error,
    isAuthenticated,
    isAdmin,
    isManager,
    canManageOrders,

    // Actions CRUD
    createOrder,
    fetchOrders,
    getOrder,
    updateOrder,
    deleteOrder,

    // Status Management
    updateOrderStatus,
    updatePaymentStatus,

    // History & Payments
    getOrderHistory,
    getOrderPayments,

    // Admin/Manager Routes
    getOrdersByClient,
    getOrdersByStatus,

    // Store Actions
    setSelectedOrder: store.setSelectedOrder,
    clearError,
  };
}
