/**
 * Store Zustand pour la gestion du panier (Cart)
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  Cart,
  CartItem,
  CartStats,
  CartAnalytics,
  CartValidationResult,
  CartSyncResult,
  CartExport,
  CartImportResult,
  ShippingMethod,
} from "@/src/types/cart.types";

interface CartState {
  // Données principales
  cart: Cart | null;
  isLoading: boolean;
  error: string | null;

  // Promotions et livraison
  appliedPromoCode: string | null;
  promoDiscount: number;
  shippingCost: number;
  selectedShippingMethod: ShippingMethod | null;
  shippingEstimate: {
    cost: number;
    estimatedDelivery: string;
    availableMethods: ShippingMethod[];
  } | null;

  // Validation et synchronisation
  validationResult: CartValidationResult | null;
  syncResult: CartSyncResult | null;
  lastSyncAt: string | null;

  // Statistiques et analytics
  stats: CartStats | null;
  analytics: CartAnalytics | null;

  // Réservation du panier
  reservation: {
    id: string | null;
    expiresAt: string | null;
    isActive: boolean;
  };

  // Getters dérivés
  itemCount: number;
  totalAmount: number;
  hasItems: boolean;
  finalTotal: number;
  isValid: boolean;
  canCheckout: boolean;
  isReserved: boolean;
  timeUntilExpiration: number | null;

  // Actions principales
  setCart: (cart: Cart) => void;
  addItem: (item: CartItem) => void;
  updateItem: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;

  // Actions promotions et livraison
  applyPromoCode: (promoCode: string, discount: number) => void;
  removePromoCode: () => void;
  setShippingCost: (cost: number, method?: ShippingMethod) => void;
  setShippingEstimate: (estimate: CartState["shippingEstimate"]) => void;
  clearShipping: () => void;

  // Actions validation et synchronisation
  setValidationResult: (result: CartValidationResult) => void;
  setSyncResult: (result: CartSyncResult) => void;
  updateLastSync: () => void;

  // Actions statistiques
  setStats: (stats: CartStats) => void;
  setAnalytics: (analytics: CartAnalytics) => void;

  // Actions réservation
  setReservation: (reservationId: string, expiresAt: string) => void;
  clearReservation: () => void;
  updateExpirationTime: () => void;

  // Actions utilitaires
  refreshCartCalculations: () => void;
  validateCartIntegrity: () => boolean;
  exportCart: () => CartExport;
  importCart: (exportData: CartExport) => CartImportResult;
}

const initialState = {
  cart: null,
  isLoading: false,
  error: null,
  appliedPromoCode: null,
  promoDiscount: 0,
  shippingCost: 0,
  selectedShippingMethod: null,
  shippingEstimate: null,
  validationResult: null,
  syncResult: null,
  lastSyncAt: null,
  stats: null,
  analytics: null,
  reservation: {
    id: null,
    expiresAt: null,
    isActive: false,
  },
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Getters dérivés
      get itemCount() {
        return get().cart?.totalItems || 0;
      },
      get totalAmount() {
        return get().cart?.totalAmount || 0;
      },
      get hasItems() {
        return (get().cart?.items.length || 0) > 0;
      },
      get finalTotal() {
        const subtotal = get().cart?.totalAmount || 0;
        const discount = get().promoDiscount;
        const shipping = get().shippingCost;
        return Math.max(0, subtotal - discount + shipping);
      },
      get isValid() {
        return get().validationResult?.valid ?? true;
      },
      get canCheckout() {
        return get().hasItems && get().isValid && !get().isLoading;
      },
      get isReserved() {
        const reservation = get().reservation;
        if (!reservation.id || !reservation.expiresAt) return false;
        return (
          new Date() < new Date(reservation.expiresAt) && reservation.isActive
        );
      },
      get timeUntilExpiration() {
        const reservation = get().reservation;
        if (!reservation.expiresAt) return null;
        const now = new Date();
        const expiresDate = new Date(reservation.expiresAt);
        const diff = expiresDate.getTime() - now.getTime();
        return diff > 0 ? Math.floor(diff / 1000) : null; // en secondes
      },

      // Actions
      setCart: (cart) =>
        set({
          cart,
          error: null,
        }),

      addItem: (item) =>
        set((state) => {
          if (!state.cart) return state;

          const existingIndex = state.cart.items.findIndex(
            (i) => i.productId === item.productId,
          );

          let newItems: CartItem[];
          if (existingIndex >= 0) {
            // Mettre à jour la quantité si le produit existe déjà
            newItems = state.cart.items.map((i, index) =>
              index === existingIndex
                ? {
                    ...i,
                    quantity: i.quantity + item.quantity,
                    subtotal: (i.quantity + item.quantity) * i.unitPrice,
                  }
                : i,
            );
          } else {
            // Ajouter le nouvel item
            newItems = [...state.cart.items, item];
          }

          const totalItems = newItems.reduce((sum, i) => sum + i.quantity, 0);
          const totalAmount = newItems.reduce((sum, i) => sum + i.subtotal, 0);

          return {
            cart: {
              ...state.cart,
              items: newItems,
              totalItems,
              totalAmount,
            },
          };
        }),

      updateItem: (itemId, quantity) =>
        set((state) => {
          if (!state.cart) return state;

          const newItems = state.cart.items.map((item) =>
            item.id === itemId
              ? { ...item, quantity, subtotal: quantity * item.unitPrice }
              : item,
          );

          const totalItems = newItems.reduce((sum, i) => sum + i.quantity, 0);
          const totalAmount = newItems.reduce((sum, i) => sum + i.subtotal, 0);

          return {
            cart: {
              ...state.cart,
              items: newItems,
              totalItems,
              totalAmount,
            },
          };
        }),

      removeItem: (itemId) =>
        set((state) => {
          if (!state.cart) return state;

          const newItems = state.cart.items.filter(
            (item) => item.id !== itemId,
          );
          const totalItems = newItems.reduce((sum, i) => sum + i.quantity, 0);
          const totalAmount = newItems.reduce((sum, i) => sum + i.subtotal, 0);

          return {
            cart: {
              ...state.cart,
              items: newItems,
              totalItems,
              totalAmount,
            },
          };
        }),

      clearCart: () =>
        set((state) => ({
          cart: state.cart
            ? {
                ...state.cart,
                items: [],
                totalItems: 0,
                totalAmount: 0,
              }
            : null,
        })),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      // Actions promotions et livraison
      applyPromoCode: (promoCode: string, discount: number) =>
        set((state) => ({
          appliedPromoCode: promoCode,
          promoDiscount: discount,
          // Recalculer le total
          finalTotal: Math.max(
            0,
            (state.cart?.totalAmount || 0) - discount + state.shippingCost,
          ),
        })),

      removePromoCode: () =>
        set((state) => ({
          appliedPromoCode: null,
          promoDiscount: 0,
          finalTotal: Math.max(
            0,
            (state.cart?.totalAmount || 0) + state.shippingCost,
          ),
        })),

      setShippingCost: (cost: number, method?: ShippingMethod) =>
        set((state) => {
          const subtotal = state.cart?.totalAmount || 0;
          const discount = state.promoDiscount;
          return {
            shippingCost: cost,
            selectedShippingMethod: method || null,
            finalTotal: Math.max(0, subtotal - discount + cost),
          };
        }),

      setShippingEstimate: (estimate) =>
        set({
          shippingEstimate: estimate,
        }),

      clearShipping: () =>
        set((state) => {
          const subtotal = state.cart?.totalAmount || 0;
          const discount = state.promoDiscount;
          return {
            shippingCost: 0,
            selectedShippingMethod: null,
            shippingEstimate: null,
            finalTotal: Math.max(0, subtotal - discount),
          };
        }),

      // Actions validation et synchronisation
      setValidationResult: (result) =>
        set({
          validationResult: result,
        }),

      setSyncResult: (result) =>
        set({
          syncResult: result,
        }),

      updateLastSync: () =>
        set({
          lastSyncAt: new Date().toISOString(),
        }),

      // Actions statistiques
      setStats: (stats) =>
        set({
          stats,
        }),

      setAnalytics: (analytics) =>
        set({
          analytics,
        }),

      // Actions réservation
      setReservation: (reservationId, expiresAt) =>
        set({
          reservation: {
            id: reservationId,
            expiresAt:
              typeof expiresAt === "string"
                ? expiresAt
                : new Date(expiresAt).toISOString(),
            isActive: true,
          },
        }),

      clearReservation: () =>
        set({
          reservation: {
            id: null,
            expiresAt: null,
            isActive: false,
          },
        }),

      updateExpirationTime: () =>
        set((state) => {
          const reservation = state.reservation;
          if (!reservation.expiresAt) return state;

          const isExpired = new Date() >= new Date(reservation.expiresAt);
          if (isExpired && reservation.isActive) {
            return {
              reservation: {
                ...reservation,
                isActive: false,
              },
            };
          }
          return state;
        }),

      // Actions utilitaires
      refreshCartCalculations: () =>
        set((state) => {
          if (!state.cart) return state;

          const totalItems = state.cart.items.reduce(
            (sum, item) => sum + item.quantity,
            0,
          );
          const totalAmount = state.cart.items.reduce(
            (sum, item) => sum + item.subtotal,
            0,
          );

          return {
            cart: {
              ...state.cart,
              totalItems,
              totalAmount,
            },
            finalTotal: Math.max(
              0,
              totalAmount - state.promoDiscount + state.shippingCost,
            ),
          };
        }),

      validateCartIntegrity: () => {
        const state = get();
        if (!state.cart) return false;

        // Vérifier que tous les items ont des données valides
        const hasInvalidItems = state.cart.items.some(
          (item) =>
            !item.id ||
            !item.productId ||
            item.quantity <= 0 ||
            item.unitPrice < 0,
        );

        if (hasInvalidItems) {
          set({ error: "Le panier contient des articles invalides" });
          return false;
        }

        // Vérifier la cohérence des calculs
        const calculatedTotalItems = state.cart.items.reduce(
          (sum, item) => sum + item.quantity,
          0,
        );
        const calculatedTotalAmount = state.cart.items.reduce(
          (sum, item) => sum + item.subtotal,
          0,
        );

        if (
          calculatedTotalItems !== state.cart.totalItems ||
          Math.abs(calculatedTotalAmount - state.cart.totalAmount) > 0.01
        ) {
          // Corriger automatiquement les calculs
          set((state) => ({
            cart: state.cart
              ? {
                  ...state.cart,
                  totalItems: calculatedTotalItems,
                  totalAmount: calculatedTotalAmount,
                }
              : null,
          }));
        }

        return true;
      },

      exportCart: () => {
        const state = get();
        if (!state.cart) {
          throw new Error("Aucun panier à exporter");
        }

        return {
          version: "1.0.0",
          exportedAt: new Date().toISOString(),
          cart: state.cart,
          metadata: {
            userAgent:
              typeof window !== "undefined"
                ? window.navigator.userAgent
                : undefined,
            platform:
              typeof window !== "undefined"
                ? window.navigator.platform
                : undefined,
          },
        };
      },

      importCart: (exportData) => {
        try {
          // Valider les données exportées
          if (
            !exportData.version ||
            !exportData.cart ||
            !exportData.exportedAt
          ) {
            return {
              success: false,
              importedItems: 0,
              skippedItems: 0,
              errors: ["Format de données invalide"],
            };
          }

          // Importer le panier
          set({ cart: exportData.cart });

          return {
            success: true,
            importedItems: exportData.cart.items.length,
            skippedItems: 0,
            errors: [],
            cart: exportData.cart,
          };
        } catch (error) {
          return {
            success: false,
            importedItems: 0,
            skippedItems: 0,
            errors: [
              error instanceof Error ? error.message : "Erreur inconnue",
            ],
          };
        }
      },

      reset: () => set(initialState),
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Persister le panier pour garder les articles entre les sessions
        cart: state.cart,
      }),
    },
  ),
);

// Hook helper pour accéder au store
export function useCartStoreHook() {
  const store = useCartStore();

  return {
    ...store,

    // Actions dérivées
    getItem: (productId: string) =>
      store.cart?.items.find((item) => item.productId === productId),

    isInCart: (productId: string) =>
      store.cart?.items.some((item) => item.productId === productId) || false,

    getItemQuantity: (productId: string) =>
      store.cart?.items.find((item) => item.productId === productId)
        ?.quantity || 0,
  };
}
