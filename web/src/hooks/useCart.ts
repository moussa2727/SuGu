/**
 * Hook de gestion du panier (Cart)
 * Intégration avec Zustand store et validation Zod
 */

import { useCallback, useState } from "react";
import { cartService } from "@/src/services/cart.service";
import { useCartStore } from "@/src/stores/cartStore";
import { useAuthStore } from "@/src/stores/authStore";
import {
  Cart,
  AddToCartData,
  ProductAvailability,
  CartStockValidation,
  CartSummary,
  PromoCodeResult,
  RemovePromoResult,
  ShippingEstimate,
  CartStats,
  CartAnalytics,
  CartValidationResult,
  CartSyncResult,
  CartExport,
  CartImportResult,
  CartQueryParams,
  CartListResponse,
} from "@/src/types/cart.types";
import {
  addToCartSchema,
  updateCartItemSchema,
  promoCodeSchema,
  shippingAddressSchema,
  productAvailabilitySchema,
  cartQuerySchema,
  cartReservationSchema,
  cartValidationSchema,
  cartSyncSchema,
  cartExportSchema,
  validateCartForCheckout,
} from "@/src/validators/cart";
import { ZodError } from "zod";

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError,
): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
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
      return { error: "Vous devez être connecté pour voir votre panier" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.getCart();

      if (!response.success) {
        setError(
          response.error?.message || "Erreur lors de la récupération du panier",
        );
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setCart(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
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
        return { error: "Vous devez être connecté pour ajouter au panier" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = addToCartSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: "Données invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.addToCart(validationResult.data);

        if (!response.success) {
          setError(
            response.error?.message || "Erreur lors de l'ajout au panier",
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCart(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Mettre à jour la quantité
  // -------------------------------------------------------------------------
  const updateQuantity = useCallback(
    async (itemId: string, quantity: number): Promise<MutationResult<Cart>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateCartItemSchema.safeParse({ quantity });

        if (!validationResult.success) {
          return {
            error: "Quantité invalide",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.updateCartItem(
          itemId,
          validationResult.data,
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la mise à jour");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCart(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Supprimer un article
  // -------------------------------------------------------------------------
  const removeFromCart = useCallback(
    async (itemId: string): Promise<MutationResult<Cart>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await cartService.removeFromCart(itemId);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de la suppression");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCart(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Vider le panier
  // -------------------------------------------------------------------------
  const clearCart = useCallback(async (): Promise<MutationResult<Cart>> => {
    if (!isAuthenticated) {
      return { error: "Vous devez être connecté" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.clearCart();

      if (!response.success) {
        setError(response.error?.message || "Erreur lors du vidage du panier");
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setCart(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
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
      return { error: "Vous devez être connecté pour passer commande" };
    }

    if (!store.hasItems) {
      return { error: "Votre panier est vide" };
    }

    setIsLoading(true);
    clearError();

    try {
      // Le backend ne prend pas de paramètres pour le checkout
      const response = await cartService.convertToOrder({});

      if (!response.success) {
        setError(response.error?.message || "Erreur lors du checkout");
        return { error: response.error?.message };
      }

      // Vider le panier local après une commande réussie
      if (response.data) {
        store.clearCart();
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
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
      quantity: number,
    ): Promise<MutationResult<ProductAvailability>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = productAvailabilitySchema.safeParse({
          productId,
          quantity,
        });

        if (!validationResult.success) {
          return {
            error: "Données invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.checkProductAvailability(
          validationResult.data.productId,
          validationResult.data.quantity,
        );

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de la vérification de disponibilité",
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError],
  );

  const validateCartStock = useCallback(async (): Promise<
    MutationResult<CartStockValidation>
  > => {
    if (!isAuthenticated) {
      return { error: "Vous devez être connecté" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.validateCartStock();

      if (!response.success) {
        setError(
          response.error?.message || "Erreur lors de la validation du stock",
        );
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, clearError]);

  // -------------------------------------------------------------------------
  // Gestion des codes promo
  // -------------------------------------------------------------------------
  const applyPromoCode = useCallback(
    async (promoCode: string): Promise<MutationResult<PromoCodeResult>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = promoCodeSchema.safeParse({ promoCode });

        if (!validationResult.success) {
          return {
            error: "Code promo invalide",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.applyPromoCode(
          validationResult.data.promoCode,
        );

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de l'application du code promo",
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError],
  );

  const removePromoCode = useCallback(async (): Promise<
    MutationResult<RemovePromoResult>
  > => {
    if (!isAuthenticated) {
      return { error: "Vous devez être connecté" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.removePromoCode();

      if (!response.success) {
        setError(
          response.error?.message ||
            "Erreur lors de la suppression du code promo",
        );
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, clearError]);

  // -------------------------------------------------------------------------
  // Estimation de livraison
  // -------------------------------------------------------------------------
  const estimateShipping = useCallback(
    async (address?: string): Promise<MutationResult<ShippingEstimate>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        if (address) {
          const validationResult = shippingAddressSchema.safeParse({ address });

          if (!validationResult.success) {
            return {
              error: "Adresse invalide",
              validationErrors: formatZodErrors(validationResult.error),
            };
          }
        }

        const response = await cartService.estimateShipping(address);

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de l'estimation de livraison",
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError],
  );

  // -------------------------------------------------------------------------
  // Résumé du panier
  // -------------------------------------------------------------------------
  const getCartSummary = useCallback(async (): Promise<
    MutationResult<CartSummary>
  > => {
    if (!isAuthenticated) {
      return { error: "Vous devez être connecté" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.getCartSummary();

      if (!response.success) {
        setError(
          response.error?.message || "Erreur lors de la récupération du résumé",
        );
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, clearError]);

  // -------------------------------------------------------------------------
  // Fonctions avancées de gestion du panier
  // -------------------------------------------------------------------------

  const getCartsList = useCallback(
    async (
      params?: CartQueryParams,
    ): Promise<MutationResult<CartListResponse>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = cartQuerySchema.safeParse(params);
        if (!validationResult.success) {
          return {
            error: "Paramètres de recherche invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.getCartsList(validationResult.data);

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de la récupération des paniers",
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError],
  );

  const getCartStats = useCallback(async (): Promise<
    MutationResult<CartStats>
  > => {
    if (!isAuthenticated) {
      return { error: "Vous devez être connecté" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.getCartStats();

      if (!response.success) {
        setError(
          response.error?.message ||
            "Erreur lors de la récupération des statistiques",
        );
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, clearError]);

  const getCartAnalytics = useCallback(
    async (
      period?: "daily" | "weekly" | "monthly",
    ): Promise<MutationResult<CartAnalytics>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await cartService.getCartAnalytics(period);

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de la récupération des analytics",
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, clearError],
  );

  const validateFullCart = useCallback(
    async (options?: {
      checkStock?: boolean;
      checkPrices?: boolean;
      checkAvailability?: boolean;
    }): Promise<MutationResult<CartValidationResult>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = cartValidationSchema.safeParse(options);
        if (!validationResult.success) {
          return {
            error: "Options de validation invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.validateCart();

        if (!response.success) {
          setError(
            response.error?.message || "Erreur lors de la validation du panier",
          );
          return { error: response.error?.message };
        }

        // Mettre à jour le store avec le résultat de validation
        if (response.data) {
          store.setValidationResult(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  const syncCartWithServer = useCallback(
    async (options?: {
      forceSync?: boolean;
      resolveConflicts?: "local" | "server" | "merge";
    }): Promise<MutationResult<CartSyncResult>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = cartSyncSchema.safeParse(options);
        if (!validationResult.success) {
          return {
            error: "Options de synchronisation invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.syncCart();

        if (!response.success) {
          setError(
            response.error?.message || "Erreur lors de la synchronisation",
          );
          return { error: response.error?.message };
        }

        // Mettre à jour le store avec le résultat de synchronisation
        if (response.data) {
          store.setSyncResult(response.data);
        }
        store.updateLastSync();

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  const exportCartData = useCallback(async (): Promise<
    MutationResult<CartExport>
  > => {
    if (!isAuthenticated) {
      return { error: "Vous devez être connecté" };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await cartService.exportCart();

      if (!response.success) {
        setError(
          response.error?.message || "Erreur lors de l'export du panier",
        );
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, clearError]);

  const importCartData = useCallback(
    async (cartData: CartExport): Promise<MutationResult<CartImportResult>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = cartExportSchema.safeParse(cartData);
        if (!validationResult.success) {
          return {
            error: "Données d'export invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.importCart(validationResult.data);

        if (!response.success) {
          setError(
            response.error?.message || "Erreur lors de l'import du panier",
          );
          return { error: response.error?.message };
        }

        // Mettre à jour le store avec le panier importé
        if (response.data?.cart) {
          store.setCart(response.data.cart);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  const reserveCart = useCallback(
    async (
      durationMinutes: number = 30,
    ): Promise<
      MutationResult<{ reservationId: string; expiresAt: string }>
    > => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      if (!store.cart) {
        return { error: "Aucun panier à réserver" };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = cartReservationSchema.safeParse({
          cartId: store.cart.id,
          durationMinutes,
        });

        if (!validationResult.success) {
          return {
            error: "Paramètres de réservation invalides",
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await cartService.reserveCart(
          store.cart.id,
          durationMinutes,
        );

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de la réservation du panier",
          );
          return { error: response.error?.message };
        }

        // Mettre à jour le store avec la réservation
        if (response.data) {
          store.setReservation(
            response.data.reservationId,
            response.data.expiresAt,
          );
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  const releaseReservation = useCallback(
    async (
      reservationId: string,
    ): Promise<MutationResult<{ success: boolean }>> => {
      if (!isAuthenticated) {
        return { error: "Vous devez être connecté" };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await cartService.releaseReservation(reservationId);

        if (!response.success) {
          setError(
            response.error?.message ||
              "Erreur lors de la libération de la réservation",
          );
          return { error: response.error?.message };
        }

        // Effacer la réservation du store
        store.clearReservation();

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAuthenticated, store, clearError],
  );

  // -------------------------------------------------------------------------
  // Utilitaires avancés
  // -------------------------------------------------------------------------

  const validateCartForCheckoutLocal = useCallback((): {
    valid: boolean;
    errors: string[];
  } => {
    if (!store.cart) {
      return { valid: false, errors: ["Aucun panier à valider"] };
    }

    try {
      validateCartForCheckout(store.cart);
      return { valid: true, errors: [] };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Erreur de validation inconnue";
      return { valid: false, errors: [message] };
    }
  }, [store.cart]);

  const refreshCartCalculations = useCallback(() => {
    store.refreshCartCalculations();
  }, [store]);

  const validateCartIntegrity = useCallback((): boolean => {
    return store.validateCartIntegrity();
  }, [store]);

  const exportCartLocal = useCallback((): CartExport => {
    return store.exportCart();
  }, [store]);

  const importCartLocal = useCallback(
    (exportData: CartExport): CartImportResult => {
      return store.importCart(exportData);
    },
    [store],
  );

  const updateExpirationTimer = useCallback(() => {
    store.updateExpirationTime();
  }, [store]);

  return {
    // État du store
    cart: store.cart,
    itemCount: store.itemCount,
    totalAmount: store.totalAmount,
    hasItems: store.hasItems,
    finalTotal: store.finalTotal,
    isValid: store.isValid,
    canCheckout: store.canCheckout,
    isReserved: store.isReserved,
    timeUntilExpiration: store.timeUntilExpiration,
    appliedPromoCode: store.appliedPromoCode,
    promoDiscount: store.promoDiscount,
    shippingCost: store.shippingCost,
    selectedShippingMethod: store.selectedShippingMethod,
    validationResult: store.validationResult,
    syncResult: store.syncResult,
    stats: store.stats,
    analytics: store.analytics,
    reservation: store.reservation,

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
    validateCartStock,
    applyPromoCode,
    removePromoCode,
    estimateShipping,
    getCartSummary,

    // Nouvelles actions avancées
    getCartsList,
    getCartStats,
    getCartAnalytics,
    validateFullCart,
    syncCartWithServer,
    exportCartData,
    importCartData,
    reserveCart,
    releaseReservation,

    // Actions utilitaires
    validateCartForCheckoutLocal,
    refreshCartCalculations,
    validateCartIntegrity,
    exportCartLocal,
    importCartLocal,
    updateExpirationTimer,
  };
}
