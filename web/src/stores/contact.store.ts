// ============================================================================
// STORE - CONTACTS
// ============================================================================
// stores/contact.store.ts
import { contactService } from "@/src/services/contact.service";
import type {
  Contact,
  ContactStatistics,
  CreateContactData,
  RespondContactData,
  ContactQueryParams,
  MarkAllAsReadResponse,
} from "@/src/types/contact";
import { create } from "zustand";

interface ContactStoreState {
  // State
  contacts: Contact[];
  selectedContact: Contact | null;
  statistics: ContactStatistics | null;
  unreadCount: number;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;

  // Actions - Public
  createContact: (data: CreateContactData) => Promise<Contact | null>;

  // Actions - Admin
  fetchAllContacts: (params?: ContactQueryParams) => Promise<void>;
  fetchContactStatistics: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  fetchContactById: (id: string) => Promise<Contact | null>;
  respondToContact: (
    id: string,
    data: RespondContactData,
  ) => Promise<Contact | null>;
  markContactAsRead: (id: string, isRead: boolean) => Promise<Contact | null>;
  markAllContactsAsRead: () => Promise<MarkAllAsReadResponse | null>;
  deleteContact: (id: string, permanent?: boolean) => Promise<boolean>;

  // Utils
  setSelectedContact: (contact: Contact | null) => void;
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleContactCreated: (unreadCount: number) => void;
  handleContactRead: (unreadCount: number) => void;
  handleContactStatisticsRefresh: () => void;
  handleContactsRefresh: () => void;
}

const initialState = {
  contacts: [],
  selectedContact: null,
  statistics: null,
  unreadCount: 0,
  total: 0,
  page: 1,
  limit: 10,
  isLoading: false,
  error: null,
};

export const useContactStore = create<ContactStoreState>((set, get) => ({
  ...initialState,

  // ==================== PUBLIC ACTIONS ====================

  createContact: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const contact = await contactService.createContact(data);
      set({ isLoading: false });
      return contact;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== ADMIN ACTIONS ====================

  fetchAllContacts: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await contactService.getAllContacts({
        ...params,
        page,
        limit,
      });
      set({
        contacts: response.data,
        total: response.total,
        unreadCount: response.unreadCount,
        page: response.page,
        limit: response.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchContactStatistics: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await contactService.getContactStatistics();
      set({ statistics: stats, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchUnreadCount: async () => {
    set({ isLoading: true, error: null });
    try {
      const { count } = await contactService.getUnreadCount();
      set({ unreadCount: count, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchContactById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const contact = await contactService.getContactById(id);
      set({ selectedContact: contact, isLoading: false });
      return contact;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  respondToContact: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const contact = await contactService.respondToContact(id, data);
      const { contacts, selectedContact } = get();
      set({
        contacts: contacts.map((c) => (c.id === id ? contact : c)),
        selectedContact: selectedContact?.id === id ? contact : selectedContact,
        isLoading: false,
      });
      // Rafraîchir le compteur non lu et les statistiques
      await get().fetchUnreadCount();
      await get().fetchContactStatistics();
      return contact;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  markContactAsRead: async (id, isRead) => {
    set({ isLoading: true, error: null });
    try {
      const contact = await contactService.markContactAsRead(id, isRead);
      const { contacts, selectedContact } = get();
      set({
        contacts: contacts.map((c) => (c.id === id ? contact : c)),
        selectedContact: selectedContact?.id === id ? contact : selectedContact,
        isLoading: false,
      });
      await get().fetchUnreadCount();
      await get().fetchContactStatistics();
      return contact;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  markAllContactsAsRead: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await contactService.markAllContactsAsRead();
      // Mettre à jour tous les contacts localement
      const { contacts } = get();
      set({
        contacts: contacts.map((c) => ({ ...c, isRead: true })),
        unreadCount: 0,
        isLoading: false,
      });
      await get().fetchContactStatistics();
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deleteContact: async (id, permanent = false) => {
    set({ isLoading: true, error: null });
    try {
      await contactService.deleteContact(id, permanent);
      const { contacts, total, selectedContact } = get();
      set({
        contacts: contacts.filter((c) => c.id !== id),
        total: total - 1,
        selectedContact: selectedContact?.id === id ? null : selectedContact,
        isLoading: false,
      });
      await get().fetchUnreadCount();
      await get().fetchContactStatistics();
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

  setSelectedContact: (contact) => {
    set({ selectedContact: contact });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  handleContactCreated: (unreadCount) => {
    set({ unreadCount });
    void get().fetchAllContacts();
    void get().fetchContactStatistics();
  },

  handleContactRead: (unreadCount) => {
    set({ unreadCount });
    void get().fetchAllContacts();
  },

  handleContactStatisticsRefresh: () => {
    void get().fetchContactStatistics();
    void get().fetchUnreadCount();
  },

  handleContactsRefresh: () => {
    void get().fetchAllContacts();
    void get().fetchUnreadCount();
    void get().fetchContactStatistics();
  },
}));
