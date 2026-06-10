// hooks/useFavorites.ts
import { useEffect, useCallback } from "react";
import { useFavoritesStore } from "@/src/stores/favorites.store";
import { useAuth } from "./useAuth";

interface UseFavoritesReturn {
  favorites: string[];
  toggleFavorite: (productId: string) => Promise<void>;
  isFavorite: (productId: string) => boolean;
  isLoading: boolean;
  count: number;
}

export function useFavorites(): UseFavoritesReturn {
  const { user, isAuthenticated } = useAuth();
  const {
    favorites,
    count,
    isLoading,
    isSyncing,
    fetchFavorites,
    toggleFavorite: toggleFavoriteStore,
    isFavorite: isFavoriteStore,
  } = useFavoritesStore();

  // Charger les favoris au montage si authentifié
  useEffect(() => {
    if (isAuthenticated) {
      fetchFavorites();
    }
  }, [isAuthenticated, fetchFavorites]);

  // WS : listeners globaux dans WsProvider → favorites.store

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!isAuthenticated) {
        console.log("Veuillez vous connecter pour ajouter aux favoris");
        return;
      }
      await toggleFavoriteStore(productId);
    },
    [isAuthenticated, toggleFavoriteStore],
  );

  const isFavorite = useCallback(
    (productId: string): boolean => {
      return isFavoriteStore(productId);
    },
    [isFavoriteStore],
  );

  const favoriteIds = favorites.map((f) => f.productId);

  return {
    favorites: favoriteIds,
    toggleFavorite,
    isFavorite,
    isLoading: isLoading || isSyncing,
    count,
  };
}
