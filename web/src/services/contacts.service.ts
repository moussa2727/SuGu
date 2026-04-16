/**
 * Service de gestion des contacts
 * Correspondance stricte avec les endpoints backend
 */

import {
  ContactResponse,
  ContactListResponse,
  CreateContactData,
  RespondContactData,
  ContactQuery,
  ContactStatistics,
  MarkAllReadResponse,
} from "@/src/types/contacts.types";
import { ApiResponse } from "@/src/types/auth.types";
import { authService } from "./auth.service";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class ContactsService {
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
  // Public Operations (No Auth Required)
  // ============================================================================

  async createContact(
    data: CreateContactData,
  ): Promise<ApiResponse<ContactResponse>> {
    return this.httpRequest<ContactResponse>("/contacts", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // ============================================================================
  // Admin Operations (Auth Required)
  // ============================================================================

  async getAllContacts(
    query?: ContactQuery,
  ): Promise<ApiResponse<ContactListResponse>> {
    const queryParams = query
      ? new URLSearchParams(
          Object.entries(query)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ).toString()
      : "";

    return this.httpRequest<ContactListResponse>(
      `/admin/contacts/all?${queryParams}`,
    );
  }

  async getContactById(id: string): Promise<ApiResponse<ContactResponse>> {
    return this.httpRequest<ContactResponse>(`/admin/contacts/${id}`);
  }

  async respondToContact(
    id: string,
    data: RespondContactData,
  ): Promise<ApiResponse<ContactResponse>> {
    return this.httpRequest<ContactResponse>(`/admin/contacts/${id}/respond`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async markAsRead(
    id: string,
    isRead: boolean = true,
  ): Promise<ApiResponse<ContactResponse>> {
    return this.httpRequest<ContactResponse>(`/admin/contacts/${id}/read`, {
      method: "PATCH",
      body: JSON.stringify({ isRead }),
    });
  }

  async markAllAsRead(): Promise<ApiResponse<MarkAllReadResponse>> {
    return this.httpRequest<MarkAllReadResponse>(
      "/admin/contacts/mark-all-read",
      {
        method: "POST",
      },
    );
  }

  async deleteContact(
    id: string,
    permanent: boolean = false,
  ): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(
      `/admin/contacts/${id}/delete?permanent=${permanent}`,
      {
        method: "DELETE",
      },
    );
  }

  // ============================================================================
  // Statistics
  // ============================================================================

  async getStatistics(): Promise<ApiResponse<ContactStatistics>> {
    return this.httpRequest<ContactStatistics>("/admin/contacts/statistics");
  }

  async getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
    return this.httpRequest<{ count: number }>("/admin/contacts/unread-count");
  }
}

export const contactsService = new ContactsService();
