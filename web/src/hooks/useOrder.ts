// hooks/useOrder.ts (Corrigé - inchangé, déjà correct)
// ============================================================================
import { useCallback, useEffect } from "react";
import { useOrderStore } from "@/src/stores/order.store";
import type {
  CreateOrderData,
  UpdateOrderData,
  UpdateOrderStatusData,
  UpdatePaymentStatusData,
  OrderQueryParams,
} from "@/src/types/order";
import { useAuth } from "./useAuth";
import { useOrdersWs } from "./useWs";

export interface UseOrdersRealtimeOptions {
  /** Room commande unique (orders:order:{id}) */
  orderId?: string;
  /** Flux client ou manager (rooms auto à la connexion ; utile si reconnexion) */
  type?: "client" | "manager";
}

/**
 * Abonnement aux rooms WebSocket /orders.
 * Les événements sont routés vers le store via WsProvider.
 */
export function useOrdersRealtime(options: UseOrdersRealtimeOptions = {}) {
  const { orderId, type } = options;
  const { isConnected, emit } = useOrdersWs();

  useEffect(() => {
    if (!isConnected) return;

    if (orderId) {
      emit("orders:subscribe", { orderId });
      return () => {
        emit("orders:unsubscribe", { orderId });
      };
    }

    if (type === "client" || type === "manager") {
      emit("orders:subscribe", { type });
      return () => {
        emit("orders:unsubscribe", { type });
      };
    }
  }, [isConnected, orderId, type, emit]);
}

export const useOrder = () => {
  const { isAuthenticated } = useAuth();
  const {
    orders,
    selectedOrder,
    total,
    page,
    limit,
    isLoading,
    error,
    commissionSummary,
    invoiceExists,
    fetchOrders,
    fetchOrderById,
    createOrder,
    updateOrder,
    updateOrderStatus,
    updatePaymentStatus,
    deleteOrder,
    fetchCommissionSummary,
    checkInvoice,
    downloadInvoice,
    deleteInvoice,
    setSelectedOrder,
    clearError,
    reset,
  } = useOrderStore();

  const { isConnected } = useOrdersWs();

  // Charger les commandes au montage si connecté
  useEffect(() => {
    if (isAuthenticated && isConnected) {
      fetchOrders();
    }
  }, [isAuthenticated, isConnected, fetchOrders]);

  // WS : WsProvider → order.store

  const handleFetchOrders = useCallback(
    async (params?: OrderQueryParams) => {
      await fetchOrders(params);
    },
    [fetchOrders],
  );

  const handleCreateOrder = useCallback(
    async (data: CreateOrderData) => {
      return await createOrder(data);
    },
    [createOrder],
  );

  const handleUpdateOrder = useCallback(
    async (id: string, data: UpdateOrderData) => {
      return await updateOrder(id, data);
    },
    [updateOrder],
  );

  const handleUpdateOrderStatus = useCallback(
    async (id: string, data: UpdateOrderStatusData) => {
      return await updateOrderStatus(id, data);
    },
    [updateOrderStatus],
  );

  const handleUpdatePaymentStatus = useCallback(
    async (id: string, data: UpdatePaymentStatusData) => {
      return await updatePaymentStatus(id, data);
    },
    [updatePaymentStatus],
  );

  const handleDeleteOrder = useCallback(
    async (id: string) => {
      return await deleteOrder(id);
    },
    [deleteOrder],
  );

  const handleDownloadInvoice = useCallback(
    async (orderId: string) => {
      const blob = await downloadInvoice(orderId);
      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `facture-${orderId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
      return blob;
    },
    [downloadInvoice],
  );

  return {
    // State
    orders,
    selectedOrder,
    total,
    page,
    limit,
    isLoading,
    error,
    commissionSummary,
    invoiceExists,
    // CRUD
    fetchOrders: handleFetchOrders,
    fetchOrderById,
    createOrder: handleCreateOrder,
    updateOrder: handleUpdateOrder,
    updateOrderStatus: handleUpdateOrderStatus,
    updatePaymentStatus: handleUpdatePaymentStatus,
    deleteOrder: handleDeleteOrder,
    // Commission
    fetchCommissionSummary,
    // Factures
    checkInvoice,
    downloadInvoice: handleDownloadInvoice,
    deleteInvoice,
    // Utils
    setSelectedOrder,
    clearError,
    reset,
  };
};
