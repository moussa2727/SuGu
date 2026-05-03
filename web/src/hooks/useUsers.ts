/**
 * Hook de gestion des utilisateurs (Admin uniquement)
 * Correspondance stricte avec les endpoints backend
 * Utilisation des validators calqués sur le backend
 */
import { useCallback, useState } from 'react';
import { usersService } from '@/src/services/users.service';
import { useAuthStore } from '@/src/stores/authStore';
import { UpdateRoleData, UserRole } from '@/src/types/auth.types';
import {
  UserResponseDto,
  UsersListResponseDto,
  CreateUserData,
  UpdateUserData,
  UpdateProfileData,
  AdminUpdateUserData,
  UpdateUserStatusData,
  UserQueryData,
} from '@/src/types/users.types';
import {
  createUserSchema,
  updateUserSchema,
  adminUpdateUserSchema,
  updateUserStatusSchema,
  userQuerySchema,
} from '@/src/validators/users';
// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

import { ZodError } from 'zod';

// ============================================================================
// Types
// ============================================================================

interface UsersState {
  users: UserResponseDto[];
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

// ============================================================================
// Hook useUsers (Admin)
// ============================================================================

export function useUsers() {
  const { user: currentUser } = useAuthStore();
  const [state, setState] = useState<UsersState>({
    users: [],
    total: 0,
    page: 1,
    limit: 10,
    isLoading: false,
    error: null,
  });

  const setLoading = useCallback((isLoading: boolean) => {
    setState(prev => ({ ...prev, isLoading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  // Vérifier si l'utilisateur est admin
  const isAdmin = currentUser?.role === 'ADMIN';

  // -------------------------------------------------------------------------
  // Lister tous les utilisateurs avec pagination et filtres
  // -------------------------------------------------------------------------
  const fetchUsers = useCallback(
    async (
      query?: UserQueryData
    ): Promise<MutationResult<UsersListResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation de la requête
        const validationResult = userQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await usersService.getAllUsers(validationResult.data);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des utilisateurs'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          setState(prev => ({
            ...prev,
            users: Array.isArray(response.data)
              ? response.data
              : response.data?.data || [],
            total: Array.isArray(response.data)
              ? response.data.length
              : response.data?.total || 0,
            page: query?.page || 1,
            limit: query?.limit || 10,
          }));
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  // -------------------------------------------------------------------------
  // Récupérer un utilisateur par ID
  // -------------------------------------------------------------------------
  const getUser = useCallback(
    async (id: string): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        const response = await usersService.getUserById(id);

        if (!response.success) {
          setError(response.error?.message || 'Utilisateur non trouvé');
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  // -------------------------------------------------------------------------
  // Créer un nouvel utilisateur
  // -------------------------------------------------------------------------
  const createUser = useCallback(
    async (data: CreateUserData): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation avec CreateUserSchema
        const validationResult = createUserSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de création invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await usersService.createUser(validationResult.data);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la création');
          return { error: response.error?.message };
        }

        // Rafraîchir la liste
        await fetchUsers({ page: state.page, limit: state.limit });

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [
      isAdmin,
      state.page,
      state.limit,
      setLoading,
      clearError,
      setError,
      fetchUsers,
    ]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour un utilisateur (UpdateUserDto)
  // -------------------------------------------------------------------------
  const updateUser = useCallback(
    async (
      id: string,
      data: UpdateUserData
    ): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation avec UpdateUserSchema
        const validationResult = updateUserSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de mise à jour invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await usersService.updateUser(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        // Mettre à jour la liste locale
        setState(prev => ({
          ...prev,
          users: prev.users.map(u =>
            u.id === id ? (response.data as UserResponseDto) : u
          ),
        }));

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour un utilisateur en tant qu'admin (AdminUpdateUserDto)
  // -------------------------------------------------------------------------
  const adminUpdateUser = useCallback(
    async (
      id: string,
      data: AdminUpdateUserData
    ): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation avec AdminUpdateUserSchema
        const validationResult = adminUpdateUserSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de mise à jour admin invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await usersService.updateUser(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour admin'
          );
          return { error: response.error?.message };
        }

        // Mettre à jour la liste locale
        setState(prev => ({
          ...prev,
          users: prev.users.map(u =>
            u.id === id ? (response.data as UserResponseDto) : u
          ),
        }));

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  // -------------------------------------------------------------------------
  // Supprimer un utilisateur
  // -------------------------------------------------------------------------
  const deleteUser = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        const response = await usersService.deleteUser(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        // Retirer de la liste locale
        setState(prev => ({
          ...prev,
          users: prev.users.filter(u => u.id !== id),
          total: prev.total - 1,
        }));

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour le statut d'un utilisateur
  // -------------------------------------------------------------------------
  const updateUserStatus = useCallback(
    async (
      id: string,
      data: UpdateUserStatusData
    ): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation avec UpdateUserStatusSchema
        const validationResult = updateUserStatusSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de statut invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await usersService.updateUserStatus(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du statut'
          );
          return { error: response.error?.message };
        }

        // Mettre à jour la liste locale
        setState(prev => ({
          ...prev,
          users: prev.users.map(u =>
            u.id === id ? (response.data as UserResponseDto) : u
          ),
        }));

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  // -------------------------------------------------------------------------
  // Actions rapides sur le statut
  // -------------------------------------------------------------------------
  const activateUser = useCallback(
    async (id: string, reason?: string) => {
      return updateUserStatus(id, { isActive: true, reason });
    },
    [updateUserStatus]
  );

  const deactivateUser = useCallback(
    async (id: string, reason?: string) => {
      return updateUserStatus(id, { isActive: false, reason });
    },
    [updateUserStatus]
  );

  const suspendUserTemporarily = useCallback(
    async (id: string, until: Date, reason?: string) => {
      return updateUserStatus(id, {
        isActive: false,
        logoutUntil: until.toISOString(),
        reason,
      });
    },
    [updateUserStatus]
  );

  // -------------------------------------------------------------------------
  // Opérations en masse
  // -------------------------------------------------------------------------
  const bulkActivate = useCallback(
    async (
      userIds: string[]
    ): Promise<MutationResult<{ activated: number }>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        const response = await usersService.bulkActivate(userIds);

        if (!response.success) {
          setError(
            response.error?.message || "Erreur lors de l'activation en masse"
          );
          return { error: response.error?.message };
        }

        // Rafraîchir la liste
        await fetchUsers({ page: state.page, limit: state.limit });

        return { data: { activated: response.data?.count || 0 } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [
      isAdmin,
      state.page,
      state.limit,
      setLoading,
      clearError,
      setError,
      fetchUsers,
    ]
  );

  const bulkDeactivate = useCallback(
    async (
      userIds: string[],
      reason?: string
    ): Promise<MutationResult<{ deactivated: number }>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        const response = await usersService.bulkDeactivate(userIds, reason);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la désactivation en masse'
          );
          return { error: response.error?.message };
        }

        // Rafraîchir la liste
        await fetchUsers({ page: state.page, limit: state.limit });

        return { data: { deactivated: response.data?.count || 0 } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [
      isAdmin,
      state.page,
      state.limit,
      setLoading,
      clearError,
      setError,
      fetchUsers,
    ]
  );

  const bulkDelete = useCallback(
    async (userIds: string[]): Promise<MutationResult<{ deleted: number }>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        const response = await usersService.bulkDelete(userIds);

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la suppression en masse'
          );
          return { error: response.error?.message };
        }

        // Rafraîchir la liste
        await fetchUsers({ page: state.page, limit: state.limit });

        return { data: { deleted: response.data?.count || 0 } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [
      isAdmin,
      state.page,
      state.limit,
      setLoading,
      clearError,
      setError,
      fetchUsers,
    ]
  );

  // -------------------------------------------------------------------------
  // Mise à jour du profil admin (endpoint /admin/profile)
  // -------------------------------------------------------------------------
  const updateAdminProfile = useCallback(
    async (
      data: UpdateProfileData
    ): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation avec UpdateProfileSchema (profil admin)
        const validationResult = updateUserSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de profil admin invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await usersService.updateAdminProfile(
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du profil'
          );
          return { error: response.error?.message };
        }

        // Mettre à jour l'utilisateur courant si c'est le même
        if (
          currentUser &&
          response.data &&
          currentUser.id === response.data.id
        ) {
          // Convertir UserResponseDto vers Partial<User> pour le store
          const userDataForStore = {
            ...response.data,
            logoutUntil: response.data.logoutUntil
              ? new Date(response.data.logoutUntil)
              : null,
            lastLogin: response.data.lastLogin
              ? new Date(response.data.lastLogin)
              : null,
            lastLogout: response.data.lastLogout
              ? new Date(response.data.lastLogout)
              : null,
            createdAt: response.data.createdAt
              ? new Date(response.data.createdAt)
              : undefined,
            updatedAt: response.data.updatedAt
              ? new Date(response.data.updatedAt)
              : undefined,
          };
          useAuthStore.getState().updateUser(userDataForStore);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError, currentUser]
  );

  // -------------------------------------------------------------------------
  // Statistiques
  // -------------------------------------------------------------------------
  const fetchStatistics = useCallback(async (): Promise<
    MutationResult<{
      total: number;
      active: number;
      inactive: number;
      byRole: Record<string, number>;
    }>
  > => {
    if (!isAdmin) {
      return { error: 'Accès réservé aux administrateurs' };
    }

    try {
      const response = await usersService.getUserStatistics();

      if (!response.success) {
        return { error: response.error?.message };
      }

      // Mapper les propriétés de l'API vers le format attendu
      const mappedData = response.data
        ? {
            total: response.data.totalUsers,
            active: response.data.activeUsers,
            inactive: response.data.inactiveUsers,
            byRole: {
              ADMIN: response.data.adminUsers,
              CLIENT: response.data.clientUsers,
              MANAGER:
                response.data.totalUsers -
                (response.data.adminUsers + response.data.clientUsers),
            },
          }
        : undefined;

      return { data: mappedData };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      return { error: message };
    }
  }, [isAdmin]);

  // -------------------------------------------------------------------------
  // Mettre à jour le rôle d'un utilisateur (promotion/rétrogradation)
  // -------------------------------------------------------------------------
  const updateUserRole = useCallback(
    async (
      id: string,
      data: UpdateRoleData
    ): Promise<MutationResult<UserResponseDto>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setLoading(true);
      clearError();

      try {
        // Validation : le rôle doit être CLIENT ou MANAGER
        if (data.role !== UserRole.CLIENT && data.role !== UserRole.MANAGER) {
          return {
            error: 'Le rôle doit être CLIENT ou MANAGER',
          };
        }

        // Validation : la raison est obligatoire pour la rétrogradation
        if (data.role === UserRole.CLIENT && !data.reason) {
          return {
            error: 'Une raison est requise pour rétrograder un manager',
          };
        }

        const response = await usersService.updateUserRole(id, data);

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du rôle'
          );
          return { error: response.error?.message };
        }

        // Mettre à jour la liste locale
        setState(prev => ({
          ...prev,
          users: prev.users.map(u =>
            u.id === id ? (response.data as UserResponseDto) : u
          ),
        }));

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, setLoading, clearError, setError]
  );

  return {
    // État
    users: state.users,
    total: state.total,
    page: state.page,
    limit: state.limit,
    isLoading: state.isLoading,
    error: state.error,
    isAdmin,

    // Actions
    fetchUsers,
    getUser,
    createUser,
    updateUser,
    adminUpdateUser,
    updateAdminProfile,
    deleteUser,
    updateUserStatus,
    updateUserRole,
    activateUser,
    deactivateUser,
    suspendUserTemporarily,
    bulkActivate,
    bulkDeactivate,
    bulkDelete,
    fetchStatistics,
    clearError,
  };
}
