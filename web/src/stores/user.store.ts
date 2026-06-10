// stores/user.store.ts
import {
  userService,
  type UpdateAdminProfileData,
} from "@/src/services/user.service";
import { useAuthStore } from "@/src/stores/auth.store";
import type {
  User,
  UserStats,
  UserQueryParams,
  CreateUserData,
  AdminUpdateUserData,
  UpdateUserStatusData,
  UpdateRoleData,
  Session,
  UserActivity,
  UserSearchResult,
  BulkOperationResponse,
} from "@/src/types/auth";
import { create } from "zustand";

interface UserStoreState {
  users: User[];
  selectedUser: User | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;
  stats: UserStats | null;
  sessions: Session[];
  userActivity: UserActivity | null;

  fetchUsers: (params?: UserQueryParams) => Promise<void>;
  fetchUserById: (id: string) => Promise<User | null>;
  createUser: (data: CreateUserData) => Promise<User | null>;
  updateUser: (id: string, data: AdminUpdateUserData) => Promise<User | null>;
  deleteUser: (id: string) => Promise<boolean>;
  updateUserStatus: (
    id: string,
    data: UpdateUserStatusData,
  ) => Promise<User | null>;
  updateUserRole: (id: string, data: UpdateRoleData) => Promise<User | null>;
  suspendUser: (
    id: string,
    until: string,
    reason: string,
  ) => Promise<User | null>;
  unsuspendUser: (id: string) => Promise<User | null>;
  updateMyProfile: (
    data: Partial<UpdateAdminProfileData>,
  ) => Promise<User | null>;
  updateAdminProfile: (data: UpdateAdminProfileData) => Promise<User | null>;
  fetchStats: () => Promise<void>;
  searchUsers: (query: string, limit?: number) => Promise<UserSearchResult[]>;
  exportUsers: () => Promise<Blob | null>;
  fetchUserSessions: (id: string) => Promise<void>;
  revokeAllUserSessions: (id: string) => Promise<boolean>;
  fetchUserActivity: (
    id: string,
    page?: number,
    limit?: number,
  ) => Promise<void>;
  bulkActivate: (
    userIds: string[],
    reason?: string,
  ) => Promise<BulkOperationResponse | null>;
  bulkDeactivate: (
    userIds: string[],
    reason?: string,
  ) => Promise<BulkOperationResponse | null>;
  setSelectedUser: (user: User | null) => void;
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleUsersListRefresh: () => void;
  handleUserProfileRefresh: (userId: string) => void;
}

const initialState = {
  users: [],
  selectedUser: null,
  total: 0,
  page: 1,
  limit: 10,
  isLoading: false,
  error: null,
  stats: null,
  sessions: [],
  userActivity: null,
};

export const useUserStore = create<UserStoreState>((set, get) => ({
  ...initialState,

  fetchUsers: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await userService.getAllUsers({
        ...params,
        page,
        limit,
      });
      set({
        users: response.data,
        total: response.total,
        page: response.page,
        limit: response.limit,
        isLoading: false,
      });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des utilisateurs",
      });
    }
  },

  fetchUserById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const user = await userService.getUserById(id);
      set({ selectedUser: user, isLoading: false });
      return user;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error ? error.message : "Utilisateur non trouvé",
      });
      return null;
    }
  },

  createUser: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const user = await userService.createUser(data);
      const { users, total } = get();
      set({ users: [user, ...users], total: total + 1, isLoading: false });
      return user;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error ? error.message : "Erreur lors de la création",
      });
      return null;
    }
  },

  updateUser: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.updateUser(id, data);
      const { users, selectedUser } = get();
      set({
        users: users.map((u) => (u.id === id ? updatedUser : u)),
        selectedUser: selectedUser?.id === id ? updatedUser : selectedUser,
        isLoading: false,
      });
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la mise à jour",
      });
      return null;
    }
  },

  deleteUser: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await userService.deleteUser(id);
      const { users, total, selectedUser } = get();
      set({
        users: users.filter((u) => u.id !== id),
        total: total - 1,
        selectedUser: selectedUser?.id === id ? null : selectedUser,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la suppression",
      });
      return false;
    }
  },

  updateUserStatus: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.updateUserStatus(id, data);
      const { users, selectedUser } = get();
      set({
        users: users.map((u) => (u.id === id ? updatedUser : u)),
        selectedUser: selectedUser?.id === id ? updatedUser : selectedUser,
        isLoading: false,
      });
      const authUser = useAuthStore.getState().user;
      if (authUser?.id === id) {
        useAuthStore.getState().updateUser(updatedUser);
      }
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du changement de statut",
      });
      return null;
    }
  },

  updateUserRole: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.updateUserRole(id, data);
      const { users, selectedUser } = get();
      set({
        users: users.map((u) => (u.id === id ? updatedUser : u)),
        selectedUser: selectedUser?.id === id ? updatedUser : selectedUser,
        isLoading: false,
      });
      const authUser = useAuthStore.getState().user;
      if (authUser?.id === id) {
        useAuthStore.getState().updateUser(updatedUser);
      }
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du changement de rôle",
      });
      return null;
    }
  },

  suspendUser: async (id, until, reason) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.suspendUser(id, until, reason);
      const { users, selectedUser } = get();
      set({
        users: users.map((u) => (u.id === id ? updatedUser : u)),
        selectedUser: selectedUser?.id === id ? updatedUser : selectedUser,
        isLoading: false,
      });
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la suspension",
      });
      return null;
    }
  },

  unsuspendUser: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.unsuspendUser(id);
      const { users, selectedUser } = get();
      set({
        users: users.map((u) => (u.id === id ? updatedUser : u)),
        selectedUser: selectedUser?.id === id ? updatedUser : selectedUser,
        isLoading: false,
      });
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la levée de suspension",
      });
      return null;
    }
  },

  updateMyProfile: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.updateMyProfile(data);
      const { users, selectedUser } = get();
      useAuthStore.getState().updateUser(updatedUser);
      set({
        users: users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
        selectedUser:
          selectedUser?.id === updatedUser.id ? updatedUser : selectedUser,
        isLoading: false,
      });
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la mise à jour",
      });
      return null;
    }
  },

  updateAdminProfile: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const updatedUser = await userService.updateAdminProfile(data);
      const { users, selectedUser } = get();
      useAuthStore.getState().updateUser(updatedUser);
      set({
        users: users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
        selectedUser:
          selectedUser?.id === updatedUser.id ? updatedUser : selectedUser,
        isLoading: false,
      });
      return updatedUser;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la mise à jour",
      });
      return null;
    }
  },

  fetchStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await userService.getStatistics();
      set({ stats, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des statistiques",
      });
    }
  },

  searchUsers: async (query, limit = 10) => {
    try {
      return await userService.searchUsers(query, limit);
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la recherche",
      });
      return [];
    }
  },

  exportUsers: async () => {
    set({ isLoading: true, error: null });
    try {
      const blob = await userService.exportUsersToCsv();
      set({ isLoading: false });
      return blob;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error ? error.message : "Erreur lors de l'export",
      });
      return null;
    }
  },

  fetchUserSessions: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const sessions = await userService.getUserSessions(id);
      set({ sessions, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des sessions",
      });
    }
  },

  revokeAllUserSessions: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await userService.revokeAllUserSessions(id);
      set({ sessions: [], isLoading: false });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la révocation des sessions",
      });
      return false;
    }
  },

  fetchUserActivity: async (id, page = 1, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const activity = await userService.getUserActivity(id, page, limit);
      set({ userActivity: activity, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement de l'activité",
      });
    }
  },

  bulkActivate: async (userIds, reason) => {
    set({ isLoading: true, error: null });
    try {
      const result = await userService.bulkActivate(userIds, reason);
      const { page, limit } = get();
      await get().fetchUsers({ page, limit });
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'activation massive",
      });
      return null;
    }
  },

  bulkDeactivate: async (userIds, reason) => {
    set({ isLoading: true, error: null });
    try {
      const result = await userService.bulkDeactivate(userIds, reason);
      const { page, limit } = get();
      await get().fetchUsers({ page, limit });
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la désactivation massive",
      });
      return null;
    }
  },

  setSelectedUser: (user) => set({ selectedUser: user }),
  clearError: () => set({ error: null }),

  handleUsersListRefresh: () => {
    void get().fetchUsers();
    void get().fetchStats();
  },

  handleUserProfileRefresh: (userId) => {
    const authUser = useAuthStore.getState().user;
    if (authUser?.id === userId) {
      void useAuthStore.getState().refreshUser();
    }
    void get().fetchUserById(userId);
    if (authUser?.role === "ADMIN") {
      void get().fetchUsers();
    }
  },

  reset: () => set(initialState),
}));
