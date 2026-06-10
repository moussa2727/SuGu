// hooks/useUsers.ts
import { useEffect, useRef } from "react";
import { useUserStore } from "@/src/stores/user.store";
import { useAuth } from "./useAuth";
import { useUsersWs } from "./useWs";

export const useUsers = () => {
  const { user } = useAuth();
  const store = useUserStore();
  const { isConnected } = useUsersWs();

  // FIX : stabiliser la référence de store.fetchUsers pour éviter une boucle infinie.
  // store est recréé à chaque render dans Zustand si utilisé directement dans les deps.
  const fetchUsersRef = useRef(store.fetchUsers);
  const fetchUserByIdRef = useRef(store.fetchUserById);
  fetchUsersRef.current = store.fetchUsers;
  fetchUserByIdRef.current = store.fetchUserById;

  useEffect(() => {
    if (user?.role === "ADMIN" && isConnected) {
      fetchUsersRef.current();
    }
  }, [user?.role, user?.id, isConnected]);

  // WS : WsProvider → user.store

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

    // Actions
    fetchUsers: store.fetchUsers,
    fetchUserById: store.fetchUserById,
    createUser: store.createUser,
    updateUser: store.updateUser,
    deleteUser: store.deleteUser,
    updateUserStatus: store.updateUserStatus,
    updateUserRole: store.updateUserRole,
    suspendUser: store.suspendUser,
    unsuspendUser: store.unsuspendUser,
    updateMyProfile: store.updateMyProfile,
    updateAdminProfile: store.updateAdminProfile,
    fetchStats: store.fetchStats,
    searchUsers: store.searchUsers,
    exportUsers: store.exportUsers,
    fetchUserSessions: store.fetchUserSessions,
    revokeAllUserSessions: store.revokeAllUserSessions,
    fetchUserActivity: store.fetchUserActivity,
    bulkActivate: store.bulkActivate,
    bulkDeactivate: store.bulkDeactivate,
    setSelectedUser: store.setSelectedUser,
    clearError: store.clearError,
    reset: store.reset,
  };
};
