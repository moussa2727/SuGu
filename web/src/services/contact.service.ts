// ============================================================================
// SERVICE - CONTACTS
// ============================================================================
// services/contact.service.ts

import { apiClient } from '@/lib/api-client';
import type {
  Contact,
  ContactListResponse,
  ContactStatistics,
  UnreadCountResponse,
  CreateContactData,
  RespondContactData,
  ContactQueryParams,
  MarkAllAsReadResponse,
} from '@/types/contact';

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
    const response = await apiClient.post<Contact>('/contacts', data);
    return response.data;
  }

  // ==================== ADMIN ROUTES ====================
  // Toutes ces routes nécessitent une authentification JWT (cookie)
  // et le rôle ADMIN

  /**
   * Récupérer tous les messages de contact (paginated)
   * @admin
   */
  async getAllContacts(params?: ContactQueryParams): Promise<ContactListResponse> {
    // Convertir ContactQueryParams en Record<string, unknown> pour apiClient
    const queryParams: Record<string, unknown> = {};
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams[key] = value;
        }
      });
    }
    
    const response = await apiClient.get<ContactListResponse>('/admin/contacts/all', { 
      params: queryParams 
    });
    return response.data;
  }

  /**
   * Récupérer les statistiques des messages
   * @admin
   */
  async getContactStatistics(): Promise<ContactStatistics> {
    const response = await apiClient.get<ContactStatistics>('/admin/contacts/statistics');
    return response.data;
  }

  /**
   * Récupérer le nombre de messages non lus
   * @admin
   */
  async getUnreadCount(): Promise<UnreadCountResponse> {
    const response = await apiClient.get<UnreadCountResponse>('/admin/contacts/unread-count');
    return response.data;
  }

  /**
   * Récupérer un message par son ID
   * @admin
   */
  async getContactById(id: string): Promise<Contact> {
    const response = await apiClient.get<Contact>(`/admin/contacts/${id}`);
    return response.data;
  }

  /**
   * Répondre à un message
   * @admin
   */
  async respondToContact(id: string, data: RespondContactData): Promise<Contact> {
    const response = await apiClient.patch<Contact>(`/admin/contacts/${id}/respond`, data);
    return response.data;
  }

  /**
   * Marquer un message comme lu/non lu
   * @admin
   */
  async markContactAsRead(id: string, isRead: boolean): Promise<Contact> {
    const response = await apiClient.patch<Contact>(`/admin/contacts/${id}/read`, { isRead });
    return response.data;
  }

  /**
   * Marquer tous les messages comme lus
   * @admin
   */
  async markAllContactsAsRead(): Promise<MarkAllAsReadResponse> {
    const response = await apiClient.post<MarkAllAsReadResponse>('/admin/contacts/mark-all-read');
    return response.data;
  }

  /**
   * Supprimer un message (soft delete ou hard delete)
   * @admin
   * @param permanent - true = suppression définitive, false = soft delete
   */
  async deleteContact(id: string, permanent: boolean = false): Promise<void> {
    await apiClient.delete(`/admin/contacts/${id}/delete`, { 
      params: { permanent } 
    });
  }
}

export const contactService = ContactService.getInstance();