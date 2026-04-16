/**
 * Hook de gestion des contacts
 * Intégration avec Zustand store et validation Zod
 */

import { useCallback, useState } from "react";
import { contactsService } from "@/src/services/contacts.service";
import { useContactsStore } from "@/src/stores/contactsStore";
import { useAuthStore } from "@/src/stores/authStore";
import {
  CreateContactData,
  RespondContactData,
  ContactQuery,
  ContactResponse,
  ContactListResponse,
  ContactStatistics,
  MarkAllReadResponse,
} from "@/src/types/contacts.types";
import {
  createContactSchema,
  respondContactSchema,
  contactQuerySchema,
} from "@/src/validators/contacts";
import { ZodError } from "zod";

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError,
): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Hook useContacts (Admin)
// ============================================================================

export function useContacts() {
  const store = useContactsStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === "ADMIN";

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Récupérer tous les contacts (Admin)
  // -------------------------------------------------------------------------
  const fetchContacts = useCallback(
    async (
      query?: ContactQuery,
    ): Promise<MutationResult<ContactListResponse>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = contactQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: "Paramètres de requête invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await contactsService.getAllContacts(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la récupération");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setContacts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Récupérer un contact par ID (Admin)
  // -------------------------------------------------------------------------
  const getContact = useCallback(
    async (id: string): Promise<MutationResult<ContactResponse>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await contactsService.getContactById(id);

        if (!response.success) {
          setError(response.error?.message || "Contact non trouvé");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSelectedContact(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Répondre à un contact (Admin)
  // -------------------------------------------------------------------------
  const respondToContact = useCallback(
    async (
      id: string,
      data: RespondContactData,
    ): Promise<MutationResult<ContactResponse>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = respondContactSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données de réponse invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await contactsService.respondToContact(
          id,
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la réponse");
          return { error: response.error?.message };
        }

        if (response.data) {
          // Le backend retourne le contact mis à jour avec adminResponse
          store.updateContact(id, response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Marquer comme lu/non lu (Admin)
  // -------------------------------------------------------------------------
  const markAsRead = useCallback(
    async (
      id: string,
      isRead: boolean = true,
    ): Promise<MutationResult<ContactResponse>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await contactsService.markAsRead(id, isRead);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la mise à jour");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.markAsRead(id, isRead);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Marquer tous comme lus (Admin)
  // -------------------------------------------------------------------------
  const markAllAsRead = useCallback(async (): Promise<
    MutationResult<MarkAllReadResponse>
  > => {
    if (!isAdmin) {
      return { error: "Accès réservé aux administrateurs" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await contactsService.markAllAsRead();

      if (!response.success) {
        setError(response.error?.message || "Erreur lors de la mise à jour");
        return { error: response.error?.message };
      }

      store.markAllAsRead();

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, store, clearError]);

  // -------------------------------------------------------------------------
  // Supprimer un contact (Admin)
  // -------------------------------------------------------------------------
  const deleteContact = useCallback(
    async (
      id: string,
      permanent: boolean = false,
    ): Promise<MutationResult<void>> => {
      if (!isAdmin) {
        return { error: "Accès réservé aux administrateurs" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await contactsService.deleteContact(id, permanent);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la suppression");
          return { error: response.error?.message };
        }

        store.removeContact(id);

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Statistiques (Admin)
  // -------------------------------------------------------------------------
  const getStatistics = useCallback(async (): Promise<
    MutationResult<ContactStatistics>
  > => {
    if (!isAdmin) {
      return { error: "Accès réservé aux administrateurs" };
    }

    try {
      const response = await contactsService.getStatistics();

      if (!response.success) {
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      return { error: message };
    }
  }, [isAdmin]);

  // -------------------------------------------------------------------------
  // Nombre de non lus (Admin)
  // -------------------------------------------------------------------------
  const getUnreadCount = useCallback(async (): Promise<
    MutationResult<{ count: number }>
  > => {
    if (!isAdmin) {
      return { error: "Accès réservé aux administrateurs" };
    }

    try {
      const response = await contactsService.getUnreadCount();

      if (!response.success) {
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      return { error: message };
    }
  }, [isAdmin]);

  return {
    // État du store
    contacts: store.contacts,
    total: store.total,
    page: store.page,
    limit: store.limit,
    unreadCount: store.unreadCount,
    selectedContact: store.selectedContact,

    // État local
    isLoading,
    error,
    isAdmin,

    // Actions
    fetchContacts,
    getContact,
    respondToContact,
    markAsRead,
    markAllAsRead,
    deleteContact,
    getStatistics,
    getUnreadCount,
    setSelectedContact: store.setSelectedContact,
    clearError,
  };
}

// ============================================================================
// Hook useContactForm (Public - pour envoyer un message)
// ============================================================================

export function useContactForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const clearError = useCallback(() => {
    setError(null);
    setIsSuccess(false);
  }, []);

  const submitContact = useCallback(
    async (
      data: CreateContactData,
    ): Promise<MutationResult<ContactResponse>> => {
      setIsLoading(true);
      clearError();
      setIsSuccess(false);

      try {
        const validationResult = createContactSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await contactsService.createContact(
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'envoi");
          return { error: response.error?.message };
        }

        setIsSuccess(true);
        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError],
  );

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setIsSuccess(false);
  }, []);

  return {
    isLoading,
    error,
    isSuccess,
    submitContact,
    clearError,
    reset,
  };
}
