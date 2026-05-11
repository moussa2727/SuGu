// hooks/useFavorites.ts (version complète avec chargement des produits)
// ============================================================================

import { useFavoritesStore } from '@/stores/favorites.store';
import { useCallback, useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useProduct } from './useProduct';
import type { Product } from '@/types/product';

interface UseFavoritesReturn {
  favorites: string[];
  favoriteProducts: Product[];
  count: number;
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  addFavorite: (productId: string) => Promise<void>;
  removeFavorite: (productId: string) => Promise<void>;
  toggleFavorite: (productId: string) => Promise<void>;
  isFavorite: (productId: string) => boolean;
  clearFavorites: () => void;
  syncWithUser: (userId: string) => Promise<void>;
  refreshFavoriteProducts: () => Promise<void>;
  clearError: () => void;
}

export const useFavorites = (): UseFavoritesReturn => {
  const {
    favorites,
    error: storeError,
    addFavorite: storeAddFavorite,
    removeFavorite: storeRemoveFavorite,
    toggleFavorite: storeToggleFavorite,
    isFavorite,
    clearFavorites,
    setFavorites,
    clearError: storeClearError,
  } = useFavoritesStore();

  const { user, isAuthenticated } = useAuthStore();
  const { fetchProducts, products, isLoading: productsLoading } = useProduct();
  
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const isLoading = productsLoading;
  const error = storeError;

  // ✅ Rafraîchir les produits favoris
  const refreshFavoriteProducts = useCallback(async () => {
    if (favorites.length === 0) {
      setFavoriteProducts([]);
      return;
    }

    try {
      await fetchProducts({ limit: 100 });
    } catch (error) {
      console.error('Error fetching favorite products:', error);
    }
  }, [favorites.length, fetchProducts]);

  // ✅ Filtrer les produits favoris
  useEffect(() => {
    if (products.length > 0 && favorites.length > 0) {
      const filtered = products.filter(product => favorites.includes(product.id));
      setFavoriteProducts(filtered);
    } else if (favorites.length === 0) {
      setFavoriteProducts([]);
    }
  }, [products, favorites]);

  // ✅ Synchronisation avec l'utilisateur connecté (depuis le backend)
  const syncWithUser = useCallback(async (userId: string) => {
    setIsSyncing(true);
    try {
      // TODO: Appeler l'API backend pour récupérer les favoris
      // const userFavorites = await favoritesService.getUserFavorites(userId);
      // setFavorites(userFavorites);
      
      // Version temporaire avec localStorage
      const savedKey = `favorites_${userId}`;
      const savedFavorites = localStorage.getItem(savedKey);
      
      if (savedFavorites) {
        const parsed = JSON.parse(savedFavorites);
        if (Array.isArray(parsed)) {
          setFavorites(parsed);
        }
      }
    } catch (error) {
      console.error('Error syncing favorites:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [setFavorites]);

  // ✅ Sauvegarde dans localStorage (temporaire)
  useEffect(() => {
    if (isAuthenticated && user?.id && !isSyncing) {
      const saveKey = `favorites_${user.id}`;
      localStorage.setItem(saveKey, JSON.stringify(favorites));
      refreshFavoriteProducts();
    }
  }, [favorites, isAuthenticated, user?.id, isSyncing, refreshFavoriteProducts]);

  // ✅ Chargement initial
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      syncWithUser(user.id);
    }
  }, [isAuthenticated, user?.id, syncWithUser]);

  // ✅ Actions avec vérification auth
  const handleToggleFavorite = useCallback(async (productId: string) => {
    if (!isAuthenticated || !user) {
      console.warn('Veuillez vous connecter pour ajouter aux favoris');
      return;
    }
    storeToggleFavorite(productId);
  }, [isAuthenticated, user, storeToggleFavorite]);

  const handleAddFavorite = useCallback(async (productId: string) => {
    if (!isAuthenticated || !user) {
      console.warn('Veuillez vous connecter pour ajouter aux favoris');
      return;
    }
    storeAddFavorite(productId);
  }, [isAuthenticated, user, storeAddFavorite]);

  const handleRemoveFavorite = useCallback(async (productId: string) => {
    storeRemoveFavorite(productId);
  }, [storeRemoveFavorite]);

  return {
    // State
    favorites,
    favoriteProducts,
    count: favoriteProducts.length,
    isLoading,
    isSyncing,
    error,
    // Actions
    addFavorite: handleAddFavorite,
    removeFavorite: handleRemoveFavorite,
    toggleFavorite: handleToggleFavorite,
    isFavorite,
    clearFavorites,
    syncWithUser,
    refreshFavoriteProducts,
    clearError: storeClearError,
  };
};