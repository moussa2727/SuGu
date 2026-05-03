/**
 * Hook de gestion des notifications
 * Intégration avec Zustand store et validation Zod
 */
import { useCallback, useState } from 'react';
import { notificationsService } from '@/src/services/notifications.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useNotificationsStore } from '@/src/stores/notificationsStore';
import {
  CreateNotificationData,
  MarkReadData,
  NotificationQuery,
  NotificationResponse,
  NotificationListResponse,
  NotificationPreferences,
} from '@/src/types/notifications.types';
import {
  createNotificationSchema,
  markReadSchema,
  notificationQuerySchema,
} from '@/src/validators/notifications';
import { ZodError } from 'zod';

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Hook useNotifications
// ============================================================================

export function useNotifications() {
  const store = useNotificationsStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canManageNotifications = isAdmin || isManager;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Créer une notification
  // -------------------------------------------------------------------------
  const createNotification = useCallback(
    async (
      data: CreateNotificationData
    ): Promise<MutationResult<NotificationResponse>> => {
      if (!canManageNotifications) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = createNotificationSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de création invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await notificationsService.createNotification(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la création');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.addNotification(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageNotifications, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer toutes les notifications
  // -------------------------------------------------------------------------
  const fetchNotifications = useCallback(
    async (
      query?: NotificationQuery
    ): Promise<MutationResult<NotificationListResponse>> => {
      if (!canManageNotifications) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = notificationQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await notificationsService.getAllNotifications(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setNotifications(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageNotifications, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer mes notifications
  // -------------------------------------------------------------------------
  const getMyNotifications = useCallback(
    async (
      query?: NotificationQuery
    ): Promise<MutationResult<NotificationListResponse>> => {
      if (!isAuthenticated) {
        return {
          error: 'Vous devez être connecté pour voir vos notifications',
        };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await notificationsService.getMyNotifications(query);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setNotifications(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer le nombre de notifications non lues
  // -------------------------------------------------------------------------
  const getUnreadCount = useCallback(async (): Promise<
    MutationResult<{ count: number }>
  > => {
    if (!isAuthenticated) {
      return { error: 'Vous devez être connecté' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await notificationsService.getUnreadCount();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setUnreadCount(response.data.count);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, store, clearError]);

  // -------------------------------------------------------------------------
  // Marquer comme lu
  // -------------------------------------------------------------------------
  const markAsRead = useCallback(
    async (data: MarkReadData): Promise<MutationResult<void>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = markReadSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await notificationsService.markAsRead(
          data.notificationId || '',
          { all: data.all }
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors du marquage');
          return { error: response.error?.message };
        }

        if (data.notificationId) {
          store.markAsRead(data.notificationId);
        } else if (data.all) {
          store.markAllAsRead();
        }

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Marquer toutes comme lues
  // -------------------------------------------------------------------------
  const markAllAsRead = useCallback(async (): Promise<MutationResult<void>> => {
    if (!isAuthenticated) {
      return { error: 'Vous devez être connecté' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await notificationsService.markAllAsRead();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors du marquage');
        return { error: response.error?.message };
      }

      store.markAllAsRead();

      return {};
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, store, clearError]);

  // -------------------------------------------------------------------------
  // Supprimer une notification
  // -------------------------------------------------------------------------
  const deleteNotification = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await notificationsService.deleteNotification(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        store.removeNotification(id);

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer les préférences
  // -------------------------------------------------------------------------
  const getPreferences = useCallback(async (): Promise<
    MutationResult<NotificationPreferences>
  > => {
    if (!isAuthenticated) {
      return { error: 'Vous devez être connecté' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await notificationsService.getPreferences();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setPreferences(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, store, clearError]);

  // -------------------------------------------------------------------------
  // Mettre à jour les préférences
  // -------------------------------------------------------------------------
  const updatePreferences = useCallback(
    async (
      data: Partial<NotificationPreferences>
    ): Promise<MutationResult<NotificationPreferences>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await notificationsService.updatePreferences(data);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setPreferences(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  return {
    // État du store
    notifications: store.notifications,
    total: store.total,
    page: store.page,
    limit: store.limit,
    totalPages: store.totalPages,
    unreadCount: store.unreadCount,
    preferences: store.preferences,

    // État local
    isLoading,
    error,
    isAuthenticated,
    isAdmin,
    isManager,
    canManageNotifications,

    // Actions
    createNotification,
    fetchNotifications,
    getMyNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getPreferences,
    updatePreferences,
    clearError,
  };
}
