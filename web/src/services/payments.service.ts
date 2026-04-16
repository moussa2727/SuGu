/**
 * Service de gestion des paiements
 * Correspondance stricte avec les endpoints backend
 */

import {
  PaymentResponse,
  PaymentListResponse,
  CreatePaymentData,
  UpdatePaymentData,
  UpdatePaymentStatusData,
  PaymentQuery,
} from "@/src/types/payments.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class PaymentsService {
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

  async createPayment(
    data: CreatePaymentData,
  ): Promise<ApiResponse<PaymentResponse>> {
    return this.httpRequest<PaymentResponse>("/payments", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getAllPayments(
    query?: PaymentQuery,
  ): Promise<ApiResponse<PaymentListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<PaymentListResponse>(`/payments?${queryParams}`);
  }

  async getPaymentById(id: string): Promise<ApiResponse<PaymentResponse>> {
    return this.httpRequest<PaymentResponse>(`/payments/${id}`);
  }

  async updatePayment(
    id: string,
    data: UpdatePaymentData,
  ): Promise<ApiResponse<PaymentResponse>> {
    return this.httpRequest<PaymentResponse>(`/payments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deletePayment(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`/payments/${id}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // Status Management
  // ============================================================================

  async updatePaymentStatus(
    id: string,
    data: UpdatePaymentStatusData,
  ): Promise<ApiResponse<PaymentResponse>> {
    return this.httpRequest<PaymentResponse>(`/payments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Order Payments
  // ============================================================================

  async getOrderPayments(
    orderId: string,
  ): Promise<ApiResponse<PaymentResponse[]>> {
    return this.httpRequest<PaymentResponse[]>(`/orders/${orderId}/payments`);
  }
}

export const paymentsService = new PaymentsService();
