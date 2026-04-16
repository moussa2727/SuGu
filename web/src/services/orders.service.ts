/**
 * Service de gestion des commandes
 * Correspondance stricte avec les endpoints backend
 */

import {
  OrderResponse,
  OrderListResponse,
  CreateOrderData,
  UpdateOrderData,
  UpdateOrderStatusData,
  UpdatePaymentStatusData,
  OrderQuery,
  OrderHistory,
  PaymentResponse,
} from "@/src/types/orders.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class OrdersService {
  private getAuthHeaders() {
    const token = authService.getToken();
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    // L'API_BASE_URL contient déjà /api/v1, donc on ajoute juste l'endpoint
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        credentials: "include",
        headers: this.getAuthHeaders(),
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data.message || data.error || `Erreur ${response.status}`,
            code: response.status.toString(),
            details: data,
          },
        };
      }

      return {
        success: true,
        data: data.data ?? data,
        message: data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: "Erreur de connexion au serveur",
          code: "NETWORK_ERROR",
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // CRUD Operations
  // ============================================================================

  async createOrder(
    data: CreateOrderData,
  ): Promise<ApiResponse<OrderResponse>> {
    return this.httpRequest<OrderResponse>("/orders", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getAllOrders(
    query?: OrderQuery,
  ): Promise<ApiResponse<OrderListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    const response = await this.httpRequest<{
      data: OrderResponse[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(`/orders?${queryParams}`);

    if (response.success && response.data) {
      return { ...response, data: response.data };
    }

    return response as ApiResponse<OrderListResponse>;
  }

  async getOrderById(id: string): Promise<ApiResponse<OrderResponse>> {
    return this.httpRequest<OrderResponse>(`/orders/${id}`);
  }

  async updateOrder(
    id: string,
    data: UpdateOrderData,
  ): Promise<ApiResponse<OrderResponse>> {
    return this.httpRequest<OrderResponse>(`/orders/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteOrder(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/orders/${id}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Status Management
  // ============================================================================

  async updateOrderStatus(
    id: string,
    data: UpdateOrderStatusData,
  ): Promise<ApiResponse<OrderResponse>> {
    return this.httpRequest<OrderResponse>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async updatePaymentStatus(
    id: string,
    data: UpdatePaymentStatusData,
  ): Promise<ApiResponse<OrderResponse>> {
    return this.httpRequest<OrderResponse>(`/orders/${id}/payment-status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Order History & Payments
  // ============================================================================

  async getOrderHistory(orderId: string): Promise<ApiResponse<OrderHistory[]>> {
    return this.httpRequest<OrderHistory[]>(`/orders/${orderId}/history`);
  }

  async getOrderPayments(
    orderId: string,
  ): Promise<ApiResponse<PaymentResponse[]>> {
    return this.httpRequest<PaymentResponse[]>(`/orders/${orderId}/payments`);
  }

  // ============================================================================
  // Admin/Manager Routes (si existantes dans le backend)
  // ============================================================================

  async getOrdersByClient(
    clientId: string,
    query?: OrderQuery,
  ): Promise<ApiResponse<OrderListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<OrderListResponse>(
      `/orders/by-client/${clientId}?${queryParams}`,
    );
  }

  async getOrdersByStatus(
    status: string,
    query?: OrderQuery,
  ): Promise<ApiResponse<OrderListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<OrderListResponse>(
      `/orders/by-status/${status}?${queryParams}`,
    );
  }
}

export const ordersService = new OrdersService();
