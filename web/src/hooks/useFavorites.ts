// hooks/useFavorites.ts
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { productService } from '@/services/product.service';

interface UseFavoritesReturn {
  favorites: string[];
  toggleFavorite: (productId: string) => Promise<void>;
  isFavorite: (productId: string) => boolean;
  isLoading: boolean;
}

export function useFavorites(): UseFavoritesReturn {
  const { user, isAuthenticated } = useAuth();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Charger les favoris depuis localStorage (simulé)
  useEffect(() => {
    if (isAuthenticated && user) {
      const saved = localStorage.getItem(`favorites_${user.id}`);
      if (saved) {
        setFavorites(JSON.parse(saved));
      }
    }
  }, [isAuthenticated, user]);

  const toggleFavorite = useCallback(async (productId: string) => {
    if (!isAuthenticated || !user) {
      // Rediriger vers login ou afficher message
      console.log('Veuillez vous connecter pour ajouter aux favoris');
      return;
    }

    setIsLoading(true);
    try {
      const newFavorites = favorites.includes(productId)
        ? favorites.filter(id => id !== productId)
        : [...favorites, productId];
      
      setFavorites(newFavorites);
      localStorage.setItem(`favorites_${user.id}`, JSON.stringify(newFavorites));
    } finally {
      setIsLoading(false);
    }
  }, [favorites, isAuthenticated, user]);

  const isFavorite = useCallback((productId: string): boolean => {
    return favorites.includes(productId);
  }, [favorites]);

  return { favorites, toggleFavorite, isFavorite, isLoading };
}