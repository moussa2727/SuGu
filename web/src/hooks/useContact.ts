// ============================================================================
// HOOK - CONTACTS
// ============================================================================
// hooks/useContact.ts
import { useCallback, useEffect } from "react";
import { useContactStore } from "@/src/stores/contact.store";
import type {
  CreateContactData,
  RespondContactData,
  ContactQueryParams,
} from "@/src/types/contact";
import { useAuth } from "./useAuth";
import { useContactsWs } from "./useWs";

export const useContact = () => {
  const { user } = useAuth();
  const {
    contacts,
    selectedContact,
    statistics,
    unreadCount,
    total,
    page,
    limit,
    isLoading,
    error,
    createContact,
    fetchAllContacts,
    fetchContactStatistics,
    fetchUnreadCount,
    fetchContactById,
    respondToContact,
    markContactAsRead,
    markAllContactsAsRead,
    deleteContact,
    setSelectedContact,
    clearError,
    reset,
  } = useContactStore();

  const { isConnected } = useContactsWs();

  // Charger les contacts et stats au montage si admin
  useEffect(() => {
    if (user?.role === "ADMIN" && isConnected) {
      fetchAllContacts();
      fetchContactStatistics();
      fetchUnreadCount();
    }
  }, [
    user,
    isConnected,
    fetchAllContacts,
    fetchContactStatistics,
    fetchUnreadCount,
  ]);

  // WS : WsProvider → contact.store

  const handleCreateContact = useCallback(
    async (data: CreateContactData) => {
      return await createContact(data);
    },
    [createContact],
  );

  const handleFetchAllContacts = useCallback(
    async (params?: ContactQueryParams) => {
      await fetchAllContacts(params);
    },
    [fetchAllContacts],
  );

  const handleRespondToContact = useCallback(
    async (id: string, data: RespondContactData) => {
      return await respondToContact(id, data);
    },
    [respondToContact],
  );

  const handleMarkContactAsRead = useCallback(
    async (id: string, isRead: boolean) => {
      return await markContactAsRead(id, isRead);
    },
    [markContactAsRead],
  );

  const handleDeleteContact = useCallback(
    async (id: string, permanent?: boolean) => {
      return await deleteContact(id, permanent);
    },
    [deleteContact],
  );

  // Calcul du taux de réponse affichable
  const responseRate = statistics?.responseRate ?? 0;

  return {
    // State
    contacts,
    selectedContact,
    statistics,
    unreadCount,
    total,
    page,
    limit,
    isLoading,
    error,
    responseRate,
    // Actions publiques
    createContact: handleCreateContact,
    // Actions admin
    fetchAllContacts: handleFetchAllContacts,
    fetchContactStatistics,
    fetchUnreadCount,
    fetchContactById,
    respondToContact: handleRespondToContact,
    markContactAsRead: handleMarkContactAsRead,
    markAllContactsAsRead,
    deleteContact: handleDeleteContact,
    // Utils
    setSelectedContact,
    clearError,
    reset,
  };
};
