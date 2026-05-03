/**
 * Store Zustand pour la gestion des contacts
 */
import {
  ContactResponse,
  ContactListResponse,
} from '@/src/types/contacts.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface ContactsState {
  // Liste des contacts
  contacts: ContactResponse[];
  total: number;
  page: number;
  limit: number;
  unreadCount: number;

  // Contact sélectionné (détail)
  selectedContact: ContactResponse | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setContacts: (data: ContactListResponse) => void;
  setSelectedContact: (contact: ContactResponse | null) => void;
  addContact: (contact: ContactResponse) => void;
  updateContact: (id: string, updates: Partial<ContactResponse>) => void;
  removeContact: (id: string) => void;
  markAsRead: (id: string, isRead: boolean) => void;
  markAsReplied: (
    id: string,
    adminResponse: string,
    respondedBy: string
  ) => void;
  markAllAsRead: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  contacts: [],
  total: 0,
  page: 1,
  limit: 10,
  unreadCount: 0,
  selectedContact: null,
  isLoading: false,
  error: null,
};

export const useContactsStore = create<ContactsState>()(
  persist(
    set => ({
      ...initialState,

      setContacts: data =>
        set({
          contacts: data.data,
          total: data.total,
          page: data.page,
          limit: data.limit,
          unreadCount: data.unreadCount,
        }),

      setSelectedContact: contact =>
        set({
          selectedContact: contact,
        }),

      addContact: contact =>
        set(state => ({
          contacts: [contact, ...state.contacts],
          total: state.total + 1,
          unreadCount: state.unreadCount + (contact.isRead ? 0 : 1),
        })),

      updateContact: (id, updates) =>
        set(state => ({
          contacts: state.contacts.map(c =>
            c.id === id ? { ...c, ...updates } : c
          ),
          selectedContact:
            state.selectedContact?.id === id
              ? { ...state.selectedContact, ...updates }
              : state.selectedContact,
        })),

      removeContact: id =>
        set(state => ({
          contacts: state.contacts.filter(c => c.id !== id),
          total: state.total - 1,
          selectedContact:
            state.selectedContact?.id === id ? null : state.selectedContact,
        })),

      markAsRead: (id, isRead) =>
        set(state => {
          const contact = state.contacts.find(c => c.id === id);
          if (!contact || contact.isRead === isRead) return state;

          const wasUnread = !contact.isRead;

          return {
            contacts: state.contacts.map(c =>
              c.id === id ? { ...c, isRead } : c
            ),
            unreadCount:
              wasUnread && isRead
                ? state.unreadCount - 1
                : !wasUnread && !isRead
                  ? state.unreadCount + 1
                  : state.unreadCount,
            selectedContact:
              state.selectedContact?.id === id
                ? { ...state.selectedContact, isRead }
                : state.selectedContact,
          };
        }),

      markAsReplied: (id, adminResponse, respondedBy) =>
        set(state => {
          const contact = state.contacts.find(c => c.id === id);
          if (!contact || contact.adminResponse) return state;

          return {
            contacts: state.contacts.map(c =>
              c.id === id
                ? {
                    ...c,
                    adminResponse,
                    respondedAt: new Date().toISOString(),
                    respondedBy,
                    isRead: true,
                  }
                : c
            ),
            unreadCount: !contact.isRead
              ? state.unreadCount - 1
              : state.unreadCount,
            selectedContact:
              state.selectedContact?.id === id
                ? {
                    ...state.selectedContact,
                    adminResponse,
                    respondedAt: new Date().toISOString(),
                    respondedBy,
                    isRead: true,
                  }
                : state.selectedContact,
          };
        }),

      markAllAsRead: () =>
        set(state => ({
          contacts: state.contacts.map(c => ({ ...c, isRead: true })),
          unreadCount: 0,
          selectedContact: state.selectedContact
            ? { ...state.selectedContact, isRead: true }
            : null,
        })),

      setLoading: isLoading => set({ isLoading }),

      setError: error => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: 'contacts-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: state => ({
        // Ne persister que les données, pas l'état de chargement
        contacts: state.contacts,
        total: state.total,
        unreadCount: state.unreadCount,
      }),
    }
  )
);

// Hook helper pour accéder au store
export function useContactsStoreHook() {
  const store = useContactsStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasUnread: store.unreadCount > 0,
    selectedContactId: store.selectedContact?.id,
    hasContacts: store.contacts.length > 0,

    // Actions groupées
    refreshList: () => store.reset(),
  };
}
