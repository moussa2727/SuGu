// ============================================================================
// SERVICE - CONTACTS
// ============================================================================
// services/contact.service.ts
import { apiClient } from "@/src/lib/api-client";
import type {
  Contact,
  ContactListResponse,
  ContactStatistics,
  UnreadCountResponse,
  CreateContactData,
  RespondContactData,
  ContactQueryParams,
  MarkAllAsReadResponse,
} from "@/src/types/contact";

class ContactService {
  private static instance: ContactService;

  static getInstance(): ContactService {
    if (!ContactService.instance) {
      ContactService.instance = new ContactService();
    }
    return ContactService.instance;
  }

  // ==================== PUBLIC ROUTES ====================

  /**
   * Envoyer un message de contact (public - sans authentification)
   * @public
   */
  async createContact(data: CreateContactData): Promise<Contact> {
    return apiClient.post<Contact>("/contacts", data);
  }

  // ==================== ADMIN ROUTES ====================
  // Toutes ces routes nécessitent une authentification JWT (cookie)
  // et le rôle ADMIN

  /**
   * Récupérer tous les messages de contact (paginated)
   * @admin
   */
  async getAllContacts(
    params?: ContactQueryParams,
  ): Promise<ContactListResponse> {
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }

    return apiClient.get<ContactListResponse>("/admin/contacts/all", {
      params: queryParams,
    });
  }

  /**
   * Récupérer les statistiques des messages
   * @admin
   */
  async getContactStatistics(): Promise<ContactStatistics> {
    return apiClient.get<ContactStatistics>("/admin/contacts/statistics");
  }

  /**
   * Récupérer le nombre de messages non lus
   * @admin
   */
  async getUnreadCount(): Promise<UnreadCountResponse> {
    return apiClient.get<UnreadCountResponse>("/admin/contacts/unread-count");
  }

  /**
   * Récupérer un message par son ID
   * @admin
   */
  async getContactById(id: string): Promise<Contact> {
    return apiClient.get<Contact>(`/admin/contacts/${id}`);
  }

  /**
   * Répondre à un message
   * @admin
   */
  async respondToContact(
    id: string,
    data: RespondContactData,
  ): Promise<Contact> {
    return apiClient.patch<Contact>(`/admin/contacts/${id}/respond`, data);
  }

  /**
   * Marquer un message comme lu/non lu
   * @admin
   */
  async markContactAsRead(id: string, isRead: boolean): Promise<Contact> {
    return apiClient.patch<Contact>(`/admin/contacts/${id}/read`, { isRead });
  }

  /**
   * Marquer tous les messages comme lus
   * @admin
   */
  async markAllContactsAsRead(): Promise<MarkAllAsReadResponse> {
    return apiClient.post<MarkAllAsReadResponse>(
      "/admin/contacts/mark-all-read",
    );
  }

  /**
   * Supprimer un message (soft delete ou hard delete)
   * @admin
   * @param permanent - true = suppression définitive, false = soft delete
   */
  async deleteContact(id: string, permanent: boolean = false): Promise<void> {
    await apiClient.delete(`/admin/contacts/${id}/delete`, {
      params: { permanent },
    });
  }
}

export const contactService = ContactService.getInstance();
