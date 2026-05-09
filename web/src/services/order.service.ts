// ============================================================================
// SERVICE - ORDER
// ============================================================================
// services/order.service.ts

import { apiClient } from '@/lib/api-client';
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
} from '@/types/order';

class OrderService {
  private static instance: OrderService;

  static getInstance(): OrderService {
    if (!OrderService.instance) {
      OrderService.instance = new OrderService();
    }
    return OrderService.instance;
  }

  // ==================== CRUD ====================

  async createOrder(data: CreateOrderData): Promise<Order> {
    const response = await apiClient.post<Order>('/orders', data);
    return response.data;
  }

  async getOrders(params?: OrderQueryParams): Promise<OrderListResponse> {
    // Convertir OrderQueryParams en Record<string, unknown> pour apiClient
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    
    const response = await apiClient.get<OrderListResponse>('/orders', { params: queryParams });
    return response.data;
  }

  async getOrderById(id: string): Promise<Order> {
    const response = await apiClient.get<Order>(`/orders/${id}`);
    return response.data;
  }

  async updateOrder(id: string, data: UpdateOrderData): Promise<Order> {
    const response = await apiClient.patch<Order>(`/orders/${id}`, data);
    return response.data;
  }

  async updateOrderStatus(id: string, data: UpdateOrderStatusData): Promise<Order> {
    const response = await apiClient.patch<Order>(`/orders/${id}/status`, data);
    return response.data;
  }

  async updatePaymentStatus(id: string, data: UpdatePaymentStatusData): Promise<Order> {
    const response = await apiClient.patch<Order>(`/orders/${id}/payment`, data);
    return response.data;
  }

  async deleteOrder(id: string): Promise<void> {
    await apiClient.delete(`/orders/${id}`);
  }

  // ==================== COMMISSION ====================

  async getCommissionSummary(params?: CommissionQueryParams): Promise<CommissionSummary> {
    // Convertir CommissionQueryParams en Record<string, unknown> pour apiClient
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    
    const response = await apiClient.get<CommissionSummary>('/orders/commission', { params: queryParams });
    return response.data;
  }

  // ==================== FACTURES ====================

  async downloadInvoice(orderId: string): Promise<Blob> {
    // Utilisation de fetch directement pour gérer le blob
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/orders/${orderId}/invoice`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.blob();
  }

  async checkInvoice(orderId: string): Promise<InvoiceCheckResult> {
    const response = await apiClient.get<InvoiceCheckResult>(`/orders/${orderId}/invoice/check`);
    return response.data;
  }

  async deleteInvoice(orderId: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/orders/${orderId}/invoice`);
    return response.data;
  }
}

export const orderService = OrderService.getInstance();