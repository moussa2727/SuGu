// stores/favorites.store.ts
// ============================================================================
// STORE - FAVORITES
// ============================================================================
import { favoriteService } from "@/src/services/favorite.service";
import type { Favorite, FavoriteProduct } from "@/src/types/favorite";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface FavoritesStoreState {
  // State
  favorites: Favorite[];
  favoriteProductsMap: Map<string, FavoriteProduct>;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  count: number;

  // Actions
  fetchFavorites: (page?: number, limit?: number) => Promise<void>;
  addFavorite: (productId: string) => Promise<Favorite | null>;
  removeFavorite: (productId: string) => Promise<boolean>;
  toggleFavorite: (productId: string) => Promise<Favorite | null>;
  isFavorite: (productId: string) => boolean;
  getFavoriteProduct: (productId: string) => FavoriteProduct | undefined;
  syncFavorites: (favoriteIds: string[]) => Promise<SyncFavoritesResult | null>;
  mergeFavorites: () => Promise<SyncFavoritesResult | null>;
  clearFavorites: () => void;
  setPage: (page: number) => void;
  clearError: () => void;
  reset: () => void;

  // WebSocket actions (appelées par le hook WS)
  handleFavoriteAdded: (
    productId: string,
    product: FavoriteProduct,
    count: number,
  ) => void;
  handleFavoriteRemoved: (productId: string, count: number) => void;
  handleFavoriteSynced: (
    total: number,
    oldCount?: number,
    newCount?: number,
  ) => void;
}

interface SyncFavoritesResult {
  merged: number;
  added: number;
  removed: number;
  total: number;
}

const initialState = {
  favorites: [],
  favoriteProductsMap: new Map(),
  total: 0,
  page: 1,
  limit: 50,
  totalPages: 0,
  isLoading: false,
  isSyncing: false,
  error: null,
  count: 0,
};

export const useFavoritesStore = create<FavoritesStoreState>()(
  persist(
    (set, get) => ({
      ...initialState,

      fetchFavorites: async (page = 1, limit = 50) => {
        set({ isLoading: true, error: null });
        try {
          const response = await favoriteService.getUserFavorites(page, limit);
          const favoritesMap = new Map<string, FavoriteProduct>();
          response.data.forEach((fav) => {
            favoritesMap.set(fav.productId, fav.product);
          });

          set({
            favorites: response.data,
            favoriteProductsMap: favoritesMap,
            total: response.total,
            page: response.page,
            limit: response.limit,
            totalPages: response.totalPages,
            count: response.total,
            isLoading: false,
          });
        } catch (error) {
          set({
            isLoading: false,
            error:
              error instanceof Error
                ? error.message
                : "Erreur lors du chargement des favoris",
          });
        }
      },

      addFavorite: async (productId: string) => {
        set({ isLoading: true, error: null });
        try {
          const favorite = await favoriteService.addFavorite({ productId });
          const { favorites, favoriteProductsMap, count } = get();

          const newFavoritesMap = new Map(favoriteProductsMap);
          newFavoritesMap.set(productId, favorite.product);

          set({
            favorites: [favorite, ...favorites],
            favoriteProductsMap: newFavoritesMap,
            count: count + 1,
            isLoading: false,
          });

          return favorite;
        } catch (error) {
          set({
            isLoading: false,
            error:
              error instanceof Error ? error.message : "Erreur lors de l'ajout",
          });
          return null;
        }
      },

      removeFavorite: async (productId: string) => {
        set({ isLoading: true, error: null });
        try {
          await favoriteService.removeFavorite(productId);
          const { favorites, favoriteProductsMap, count } = get();

          const newFavoritesMap = new Map(favoriteProductsMap);
          newFavoritesMap.delete(productId);

          set({
            favorites: favorites.filter((f) => f.productId !== productId),
            favoriteProductsMap: newFavoritesMap,
            count: count - 1,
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

      toggleFavorite: async (productId: string) => {
        const { isFavorite, addFavorite, removeFavorite } = get();

        if (isFavorite(productId)) {
          await removeFavorite(productId);
          return null;
        } else {
          return await addFavorite(productId);
        }
      },

      isFavorite: (productId: string) => {
        const { favoriteProductsMap } = get();
        return favoriteProductsMap.has(productId);
      },

      getFavoriteProduct: (productId: string) => {
        const { favoriteProductsMap } = get();
        return favoriteProductsMap.get(productId);
      },

      syncFavorites: async (favoriteIds: string[]) => {
        set({ isSyncing: true, error: null });
        try {
          const result = await favoriteService.syncFavorites({ favoriteIds });

          // Re-fetch pour mettre à jour l'état
          await get().fetchFavorites(get().page, get().limit);

          set({ isSyncing: false });
          return result;
        } catch (error) {
          set({
            isSyncing: false,
            error:
              error instanceof Error
                ? error.message
                : "Erreur lors de la synchronisation",
          });
          return null;
        }
      },

      mergeFavorites: async () => {
        set({ isSyncing: true, error: null });
        try {
          const result = await favoriteService.mergeFavorites();

          // Re-fetch pour mettre à jour l'état
          await get().fetchFavorites(get().page, get().limit);

          set({ isSyncing: false });
          return result;
        } catch (error) {
          set({
            isSyncing: false,
            error:
              error instanceof Error
                ? error.message
                : "Erreur lors de la fusion",
          });
          return null;
        }
      },

      // WebSocket handlers
      handleFavoriteAdded: (
        productId: string,
        product: FavoriteProduct,
        count: number,
      ) => {
        const { favorites, favoriteProductsMap } = get();

        // Éviter les doublons
        if (favoriteProductsMap.has(productId)) return;

        const newFavorite: Favorite = {
          id: `ws-${Date.now()}`,
          productId,
          product,
          createdAt: new Date(),
        };

        const newFavoritesMap = new Map(favoriteProductsMap);
        newFavoritesMap.set(productId, product);

        set({
          favorites: [newFavorite, ...favorites],
          favoriteProductsMap: newFavoritesMap,
          count,
        });
      },

      handleFavoriteRemoved: (productId: string, count: number) => {
        const { favorites, favoriteProductsMap } = get();

        const newFavoritesMap = new Map(favoriteProductsMap);
        newFavoritesMap.delete(productId);

        set({
          favorites: favorites.filter((f) => f.productId !== productId),
          favoriteProductsMap: newFavoritesMap,
          count,
        });
      },

      handleFavoriteSynced: (
        total: number,
        oldCount?: number,
        newCount?: number,
      ) => {
        set({ count: total, total });
        // Optionnel: re-fetch pour être sûr
        get().fetchFavorites(get().page, get().limit);
      },

      clearFavorites: () => {
        set({
          favorites: [],
          favoriteProductsMap: new Map(),
          count: 0,
          total: 0,
        });
      },

      setPage: (page: number) => {
        set({ page });
        get().fetchFavorites(page, get().limit);
      },

      clearError: () => {
        set({ error: null });
      },

      reset: () => {
        set(initialState);
      },
    }),
    {
      name: "favorites-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        favorites: state.favorites,
        count: state.count,
        total: state.total,
      }),
    },
  ),
);
