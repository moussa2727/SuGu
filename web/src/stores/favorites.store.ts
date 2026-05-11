// stores/favorites.store.ts
// ============================================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface FavoritesStoreState {
  favorites: string[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  addFavorite: (productId: string) => void;
  removeFavorite: (productId: string) => void;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  clearFavorites: () => void;
  setFavorites: (favorites: string[]) => void;
  clearError: () => void;
}

const initialState = {
  favorites: [],
  isLoading: false,
  error: null,
};

// ✅ Version correcte pour Zustand v4+
export const useFavoritesStore = create<FavoritesStoreState>()(
  persist(
    (set, get) => ({
      ...initialState,

      addFavorite: (productId: string) => {
        const { favorites } = get();
        if (!favorites.includes(productId)) {
          set({ favorites: [...favorites, productId] });
        }
      },

      removeFavorite: (productId: string) => {
        const { favorites } = get();
        set({ favorites: favorites.filter(id => id !== productId) });
      },

      toggleFavorite: (productId: string) => {
        const { favorites } = get();
        if (favorites.includes(productId)) {
          set({ favorites: favorites.filter(id => id !== productId) });
        } else {
          set({ favorites: [...favorites, productId] });
        }
      },

      isFavorite: (productId: string) => {
        const { favorites } = get();
        return favorites.includes(productId);
      },

      clearFavorites: () => {
        set({ favorites: [] });
      },

      setFavorites: (favorites: string[]) => {
        set({ favorites });
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'user-favorites', // key dans localStorage
      storage: createJSONStorage(() => localStorage), // ✅ Utiliser 'storage' au lieu de 'getStorage'
    }
  )
);