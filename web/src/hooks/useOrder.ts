// ============================================================================
// HOOK - ORDER
// ============================================================================
// hooks/useOrder.ts

import { useOrderStore } from '@/stores/order.store';
import { useCallback } from 'react';
import type {
  CreateOrderData,
  UpdateOrderData,
  UpdateOrderStatusData,
  UpdatePaymentStatusData,
  OrderQueryParams,
} from '@/types/order';

export const useOrder = () => {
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

  const handleFetchOrders = useCallback(async (params?: OrderQueryParams) => {
    await fetchOrders(params);
  }, [fetchOrders]);

  const handleCreateOrder = useCallback(async (data: CreateOrderData) => {
    return await createOrder(data);
  }, [createOrder]);

  const handleUpdateOrder = useCallback(async (id: string, data: UpdateOrderData) => {
    return await updateOrder(id, data);
  }, [updateOrder]);

  const handleUpdateOrderStatus = useCallback(async (id: string, data: UpdateOrderStatusData) => {
    return await updateOrderStatus(id, data);
  }, [updateOrderStatus]);

  const handleUpdatePaymentStatus = useCallback(async (id: string, data: UpdatePaymentStatusData) => {
    return await updatePaymentStatus(id, data);
  }, [updatePaymentStatus]);

  const handleDeleteOrder = useCallback(async (id: string) => {
    return await deleteOrder(id);
  }, [deleteOrder]);

  const handleDownloadInvoice = useCallback(async (orderId: string) => {
    const blob = await downloadInvoice(orderId);
    if (blob) {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `facture-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
    return blob;
  }, [downloadInvoice]);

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