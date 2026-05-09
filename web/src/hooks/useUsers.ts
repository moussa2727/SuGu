// ============================================================================
// hooks/useUsers.ts
// ============================================================================

import { useUserStore } from '@/stores/user.store';
import { useCallback } from 'react';
import type { UserQueryParams } from '@/types/auth';

export const useUsers = () => {
  const {
    users = [],           // ✅ Valeur par défaut
    selectedUser = null,
    total = 0,
    page = 1,
    limit = 10,
    isLoading = false,
    error = null,
    stats = null,
    sessions = [],
    userActivity = null,
    fetchUsers,
    fetchUserById,
    createUser,
    updateUser,
    deleteUser,
    updateUserStatus,
    updateUserRole,
    suspendUser,
    unsuspendUser,
    updateAdminProfile,
    fetchStats,
    searchUsers,
    exportUsers,
    fetchUserSessions,
    revokeAllUserSessions,
    fetchUserActivity,
    bulkActivate,
    bulkDeactivate,
    setSelectedUser,
    clearError,
    reset,
  } = useUserStore();

  const handleFetchUsers = useCallback(async (params?: UserQueryParams) => {
    await fetchUsers(params);
  }, [fetchUsers]);

  const handleFetchUserById = useCallback(async (id: string) => {
    return await fetchUserById(id);
  }, [fetchUserById]);

  const handleCreateUser = useCallback(async (
    data: Parameters<typeof createUser>[0]
  ) => {
    return await createUser(data);
  }, [createUser]);

  const handleUpdateUser = useCallback(async (
    id: string,
    data: Parameters<typeof updateUser>[1]
  ) => {
    return await updateUser(id, data);
  }, [updateUser]);

  const handleDeleteUser = useCallback(async (id: string) => {
    return await deleteUser(id);
  }, [deleteUser]);

  const handleUpdateUserStatus = useCallback(async (
    id: string,
    data: Parameters<typeof updateUserStatus>[1]
  ) => {
    return await updateUserStatus(id, data);
  }, [updateUserStatus]);

  const handleUpdateUserRole = useCallback(async (
    id: string,
    data: Parameters<typeof updateUserRole>[1]
  ) => {
    return await updateUserRole(id, data);
  }, [updateUserRole]);

  const handleSuspendUser = useCallback(async (
    id: string,
    until: string,
    reason: string
  ) => {
    return await suspendUser(id, until, reason);
  }, [suspendUser]);

  const handleUnsuspendUser = useCallback(async (id: string) => {
    return await unsuspendUser(id);
  }, [unsuspendUser]);

  const handleUpdateAdminProfile = useCallback(async (
    data: Parameters<typeof updateAdminProfile>[0]
  ) => {
    return await updateAdminProfile(data);
  }, [updateAdminProfile]);

  const handleFetchStats = useCallback(async () => {
    await fetchStats();
  }, [fetchStats]);

  const handleSearchUsers = useCallback(async (query: string, limit?: number) => {
    return await searchUsers(query, limit);
  }, [searchUsers]);

  const handleExportUsers = useCallback(async () => {
    return await exportUsers();
  }, [exportUsers]);

  const handleFetchUserSessions = useCallback(async (id: string) => {
    await fetchUserSessions(id);
  }, [fetchUserSessions]);

  const handleRevokeAllUserSessions = useCallback(async (id: string) => {
    return await revokeAllUserSessions(id);
  }, [revokeAllUserSessions]);

  const handleFetchUserActivity = useCallback(async (
    id: string,
    page?: number,
    limit?: number
  ) => {
    await fetchUserActivity(id, page, limit);
  }, [fetchUserActivity]);

  const handleBulkActivate = useCallback(async (
    userIds: string[],
    reason?: string
  ) => {
    return await bulkActivate(userIds, reason);
  }, [bulkActivate]);

  const handleBulkDeactivate = useCallback(async (
    userIds: string[],
    reason?: string
  ) => {
    return await bulkDeactivate(userIds, reason);
  }, [bulkDeactivate]);

  return {
    // State
    users,
    selectedUser,
    total,
    page,
    limit,
    isLoading,
    error,
    stats,
    sessions,
    userActivity,
    // CRUD
    fetchUsers: handleFetchUsers,
    fetchUserById: handleFetchUserById,
    createUser: handleCreateUser,
    updateUser: handleUpdateUser,
    deleteUser: handleDeleteUser,
    updateUserStatus: handleUpdateUserStatus,
    updateUserRole: handleUpdateUserRole,
    suspendUser: handleSuspendUser,
    unsuspendUser: handleUnsuspendUser,
    updateAdminProfile: handleUpdateAdminProfile,
    // Stats & recherche
    fetchStats: handleFetchStats,
    searchUsers: handleSearchUsers,
    exportUsers: handleExportUsers,
    // Sessions
    fetchUserSessions: handleFetchUserSessions,
    revokeAllUserSessions: handleRevokeAllUserSessions,
    // Activité
    fetchUserActivity: handleFetchUserActivity,
    // Opérations massives
    bulkActivate: handleBulkActivate,
    bulkDeactivate: handleBulkDeactivate,
    // Utilitaires
    setSelectedUser,
    clearError,
    reset,
  };
};