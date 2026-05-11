// hooks/useUsers.ts

import { useUserStore } from '@/stores/user.store';

export const useUsers = () => {
  const store = useUserStore();

  return {
    // State
    users: store.users,
    selectedUser: store.selectedUser,
    total: store.total,
    page: store.page,
    limit: store.limit,
    isLoading: store.isLoading,
    error: store.error,
    stats: store.stats,
    sessions: store.sessions,
    userActivity: store.userActivity,

    // Actions directes (sans wrapper)
    fetchUsers: store.fetchUsers,
    fetchUserById: store.fetchUserById,
    createUser: store.createUser,
    updateUser: store.updateUser,
    deleteUser: store.deleteUser,
    updateUserStatus: store.updateUserStatus,
    updateUserRole: store.updateUserRole,
    suspendUser: store.suspendUser,
    unsuspendUser: store.unsuspendUser,
    updateAdminProfile: store.updateAdminProfile,
    fetchStats: store.fetchStats,
    searchUsers: store.searchUsers,
    exportUsers: store.exportUsers,
    fetchUserSessions: store.fetchUserSessions,
    revokeAllUserSessions: store.revokeAllUserSessions,
    fetchUserActivity: store.fetchUserActivity,
    bulkActivate: store.bulkActivate,
    bulkDeactivate: store.bulkDeactivate,
    logoutAll: store.logoutAll,
    setSelectedUser: store.setSelectedUser,
    clearError: store.clearError,
    reset: store.reset,
  };
};