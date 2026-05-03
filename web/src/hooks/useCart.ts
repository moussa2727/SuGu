/**
 * Hook de gestion du panier (Cart)
 * Simplifié pour correspondre strictement au backend
 */
import { useCallback, useState } from 'react';
import { cartService } from '@/src/services/cart.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useCartStore } from '@/src/stores/cartStore';
import {
  Cart,
  AddToCartData,
  UpdateCartItemData,
} from '@/src/types/cart.types';
import { addToCartSchema, updateCartItemSchema } from '@/src/validators/cart';
import { ZodError } from 'zod';

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Hook useCart
// ============================================================================

export function useCart() {
  const store = useCartStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Récupérer le panier
  // -------------------------------------------------------------------------
  const fetchCart = useCallback(async (): Promise<MutationResult<Cart>> => {
    if (!isAuthenticated) {
      return { error: 'Vous devez être connecté pour voir votre panier' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.getCart();

      if (!response.success) {
        setError(
          response.error?.message || 'Erreur lors de la récupération du panier'
        );
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setCart(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, store, clearError]);

  // -------------------------------------------------------------------------
  // Ajouter au panier
  // -------------------------------------------------------------------------
  const addToCart = useCallback(
    async (data: AddToCartData): Promise<MutationResult<Cart>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté pour ajouter au panier' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = addToCartSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.addToCart(validationResult.data);

        if (!response.success) {
          setError(
            response.error?.message || "Erreur lors de l'ajout au panier"
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCart(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour la quantité
  // -------------------------------------------------------------------------
  const updateQuantity = useCallback(
    async (itemId: string, quantity: number): Promise<MutationResult<Cart>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateCartItemSchema.safeParse({ quantity });

        if (!validationResult.success) {
          return {
            error: 'Quantité invalide',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.updateCartItem(
          itemId,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCart(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Supprimer un article
  // -------------------------------------------------------------------------
  const removeFromCart = useCallback(
    async (itemId: string): Promise<MutationResult<Cart>> => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await cartService.removeFromCart(itemId);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCart(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Vider le panier
  // -------------------------------------------------------------------------
  const clearCart = useCallback(async (): Promise<MutationResult<Cart>> => {
    if (!isAuthenticated) {
      return { error: 'Vous devez être connecté' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.clearCart();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors du vidage du panier');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setCart(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, store, clearError]);

  // -------------------------------------------------------------------------
  // Convertir en commande (checkout)
  // -------------------------------------------------------------------------
  const checkout = useCallback(async (): Promise<
    MutationResult<{ orderId: string; orderNumber: string }>
  > => {
    if (!isAuthenticated) {
      return { error: 'Vous devez être connecté pour passer commande' };
    }

    if (!store.hasItems) {
      return { error: 'Votre panier est vide' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.convertToOrder();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors du checkout');
        return { error: response.error?.message };
      }

      // Vider le panier local après une commande réussie
      if (response.data) {
        store.clearCart();
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, store, clearError]);

  // -------------------------------------------------------------------------
  // Sync panier avec le serveur
  // -------------------------------------------------------------------------
  const syncCart = useCallback(async () => {
    if (isAuthenticated) {
      await fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  // -------------------------------------------------------------------------
  // Validation de disponibilité des produits
  // -------------------------------------------------------------------------
  const checkProductAvailability = useCallback(
    async (
      productId: string,
      quantity: number
    ): Promise<
      MutationResult<{ available: boolean; currentStock: number }>
    > => {
      if (!isAuthenticated) {
        return { error: 'Vous devez être connecté' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await cartService.checkProductAvailability(
          productId,
          quantity
        );

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la vérification de disponibilité'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError]
  );

  return {
    // État du store
    cart: store.cart,
    itemCount: store.itemCount,
    totalAmount: store.totalAmount,
    hasItems: store.hasItems,

    // État local
    isLoading,
    error,
    isAuthenticated,

    // Actions de base
    fetchCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    checkout,
    syncCart,
    clearError,

    // Actions avancées
    checkProductAvailability,
  };
}
