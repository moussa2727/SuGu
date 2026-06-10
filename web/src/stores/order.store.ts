// stores/order.store.ts (Corrigé)
// ============================================================================
import { orderService } from "@/src/services/order.service";
import type {
  Order,
  CreateOrderData,
  UpdateOrderData,
  UpdateOrderStatusData,
  UpdatePaymentStatusData,
  OrderQueryParams,
  CommissionSummary,
} from "@/src/types/order";
import { create } from "zustand";

interface OrderStoreState {
  // State
  orders: Order[];
  selectedOrder: Order | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;
  commissionSummary: CommissionSummary | null;
  invoiceExists: Record<string, boolean>;

  // Actions
  fetchOrders: (params?: OrderQueryParams) => Promise<void>;
  fetchOrderById: (id: string) => Promise<Order | null>;
  createOrder: (data: CreateOrderData) => Promise<Order | null>;
  updateOrder: (id: string, data: UpdateOrderData) => Promise<Order | null>;
  updateOrderStatus: (
    id: string,
    data: UpdateOrderStatusData,
  ) => Promise<Order | null>;
  updatePaymentStatus: (
    id: string,
    data: UpdatePaymentStatusData,
  ) => Promise<Order | null>;
  deleteOrder: (id: string) => Promise<boolean>;

  // Commission
  fetchCommissionSummary: (params?: { days?: number }) => Promise<void>;

  // Invoice
  checkInvoice: (orderId: string) => Promise<boolean>;
  downloadInvoice: (orderId: string) => Promise<Blob | null>;
  deleteInvoice: (orderId: string) => Promise<boolean>;

  // Utils
  setSelectedOrder: (order: Order | null) => void;
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleOrdersRefresh: () => void;
  handleOrderEvent: (orderId: string) => void;
}

const initialState = {
  orders: [],
  selectedOrder: null,
  total: 0,
  page: 1,
  limit: 20,
  isLoading: false,
  error: null,
  commissionSummary: null,
  invoiceExists: {},
};

export const useOrderStore = create<OrderStoreState>((set, get) => ({
  ...initialState,

  // ==================== CRUD ====================

  fetchOrders: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 20 } = params;
      const response = await orderService.getOrders({ ...params, page, limit });
      set({
        orders: response.data,
        total: response.meta.total,
        page: response.meta.page,
        limit: response.meta.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchOrderById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const order = await orderService.getOrderById(id);
      set({ selectedOrder: order, isLoading: false });
      return order;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  createOrder: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const order = await orderService.createOrder(data);
      const { orders, total } = get();
      set({
        orders: [order, ...orders],
        total: total + 1,
        isLoading: false,
      });
      return order;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateOrder: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const order = await orderService.updateOrder(id, data);
      const { orders, selectedOrder } = get();
      set({
        orders: orders.map((o) => (o.id === id ? order : o)),
        selectedOrder: selectedOrder?.id === id ? order : selectedOrder,
        isLoading: false,
      });
      return order;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateOrderStatus: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const order = await orderService.updateOrderStatus(id, data);
      const { orders, selectedOrder } = get();
      set({
        orders: orders.map((o) => (o.id === id ? order : o)),
        selectedOrder: selectedOrder?.id === id ? order : selectedOrder,
        isLoading: false,
      });
      return order;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updatePaymentStatus: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const order = await orderService.updatePaymentStatus(id, data);
      const { orders, selectedOrder } = get();
      set({
        orders: orders.map((o) => (o.id === id ? order : o)),
        selectedOrder: selectedOrder?.id === id ? order : selectedOrder,
        isLoading: false,
      });
      return order;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deleteOrder: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await orderService.deleteOrder(id);
      const { orders, total, selectedOrder } = get();
      set({
        orders: orders.filter((o) => o.id !== id),
        total: total - 1,
        selectedOrder: selectedOrder?.id === id ? null : selectedOrder,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return false;
    }
  },

  // ==================== COMMISSION ====================

  fetchCommissionSummary: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const summary = await orderService.getCommissionSummary(params);
      set({ commissionSummary: summary, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== FACTURES ====================

  checkInvoice: async (orderId) => {
    try {
      const result = await orderService.checkInvoice(orderId);
      const { invoiceExists } = get();
      set({ invoiceExists: { ...invoiceExists, [orderId]: result.exists } });
      return result.exists;
    } catch {
      return false;
    }
  },

  downloadInvoice: async (orderId) => {
    set({ isLoading: true, error: null });
    try {
      const blob = await orderService.downloadInvoice(orderId);
      set({ isLoading: false });
      return blob;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deleteInvoice: async (orderId) => {
    set({ isLoading: true, error: null });
    try {
      await orderService.deleteInvoice(orderId);
      const { invoiceExists } = get();
      set({
        invoiceExists: { ...invoiceExists, [orderId]: false },
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return false;
    }
  },

  // ==================== UTILS ====================

  setSelectedOrder: (order) => {
    set({ selectedOrder: order });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  handleOrdersRefresh: () => {
    void get().fetchOrders();
  },

  handleOrderEvent: (orderId) => {
    const { selectedOrder } = get();
    if (selectedOrder?.id === orderId) {
      void get().fetchOrderById(orderId);
    }
    void get().fetchOrders();
  },
}));
