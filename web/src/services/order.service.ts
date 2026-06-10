// services/order.service.ts (Corrigé)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
import type {
  Order,
  OrderListResponse,
  CreateOrderData,
  UpdateOrderData,
  UpdateOrderStatusData,
  UpdatePaymentStatusData,
  OrderQueryParams,
  CommissionQueryParams,
  CommissionSummary,
  InvoiceCheckResult,
} from "@/src/types/order";

class OrderService {
  private static instance: OrderService;

  static getInstance(): OrderService {
    if (!OrderService.instance) {
      OrderService.instance = new OrderService();
    }
    return OrderService.instance;
  }

  private generateUUID(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // ==================== CRUD ====================

  async createOrder(data: CreateOrderData): Promise<Order> {
    const idempotencyKey = this.generateUUID();
    //  Utiliser fetch directement pour les headers personnalisés
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "idempotency-key": idempotencyKey,
      },
      credentials: "include",
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async getOrders(params?: OrderQueryParams): Promise<OrderListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    return apiClient.get<OrderListResponse>("/orders", { params: queryParams });
  }

  async getOrderById(id: string): Promise<Order> {
    return apiClient.get<Order>(`/orders/${id}`);
  }

  async updateOrder(id: string, data: UpdateOrderData): Promise<Order> {
    return apiClient.patch<Order>(`/orders/${id}`, data);
  }

  async updateOrderStatus(
    id: string,
    data: UpdateOrderStatusData,
  ): Promise<Order> {
    const idempotencyKey = this.generateUUID();
    //  Utiliser fetch directement pour les headers personnalisés
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/orders/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "idempotency-key": idempotencyKey,
      },
      credentials: "include",
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async updatePaymentStatus(
    id: string,
    data: UpdatePaymentStatusData,
  ): Promise<Order> {
    const idempotencyKey = this.generateUUID();
    //  Utiliser fetch directement pour les headers personnalisés
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/orders/${id}/payment`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "idempotency-key": idempotencyKey,
      },
      credentials: "include",
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async deleteOrder(id: string): Promise<void> {
    await apiClient.delete(`/orders/${id}`);
  }

  // ==================== COMMISSION ====================

  async getCommissionSummary(
    params?: CommissionQueryParams,
  ): Promise<CommissionSummary> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    return apiClient.get<CommissionSummary>("/orders/commission", {
      params: queryParams,
    });
  }

  // ==================== FACTURES ====================

  async downloadInvoice(orderId: string): Promise<Blob> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/orders/${orderId}/invoice`, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.blob();
  }

  async checkInvoice(orderId: string): Promise<InvoiceCheckResult> {
    return apiClient.get<InvoiceCheckResult>(
      `/orders/${orderId}/invoice/check`,
    );
  }

  async deleteInvoice(orderId: string): Promise<{ message: string }> {
    return apiClient.delete<{ message: string }>(`/orders/${orderId}/invoice`);
  }
}

export const orderService = OrderService.getInstance();
