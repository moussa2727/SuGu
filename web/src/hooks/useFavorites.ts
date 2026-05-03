'use client';

import { useState, useEffect, useCallback } from 'react';
import { ProductResponse } from '@/src/types/products.types';

const FAVORITES_KEY = 'sugu_favorites';

export function useFavorites() {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoaded, setIsLoaded] = useState(false);

  // Charger les favoris depuis localStorage au montage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(FAVORITES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setFavorites(new Set(parsed));
      }
    } catch {
      // Ignorer les erreurs localStorage
    }
    setIsLoaded(true);
  }, []);

  // Sauvegarder dans localStorage à chaque changement
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
      } catch {
        // Ignorer les erreurs localStorage
      }
    }
  }, [favorites, isLoaded]);

  const isFavorite = useCallback(
    (productId: string) => favorites.has(productId),
    [favorites]
  );

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  }, []);

  const addFavorite = useCallback((productId: string) => {
    setFavorites(prev => new Set(prev).add(productId));
  }, []);

  const removeFavorite = useCallback((productId: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });
  }, []);

  const clearFavorites = useCallback(() => {
    setFavorites(new Set());
  }, []);

  return {
    favorites: [...favorites],
    isFavorite,
    toggleFavorite,
    addFavorite,
    removeFavorite,
    clearFavorites,
    count: favorites.size,
  };
}

export default useFavorites;
