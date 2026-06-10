// ============================================================================
// STORE - CART
// ============================================================================
// stores/cart.store.ts
import { cartService } from "@/src/services/cart.service";
import type {
  CartResponse,
  AddToCartData,
  UpdateCartItemData,
  CheckoutResult,
} from "@/src/types/cart";
import { create } from "zustand";
import { useAuthStore } from "./auth.store";
import { getOrCreateSessionId } from "../utils/session";

interface CartStoreState {
  // State
  cart: CartResponse | null;
  isLoading: boolean;
  error: string | null;
  isCheckingOut: boolean;

  // Actions
  fetchCart: () => Promise<CartResponse | null>;
  addToCart: (data: AddToCartData) => Promise<CartResponse | null>;
  updateCartItem: (
    itemId: string,
    data: UpdateCartItemData,
  ) => Promise<CartResponse | null>;
  removeFromCart: (itemId: string) => Promise<CartResponse | null>;
  clearCart: () => Promise<CartResponse | null>;
  checkout: () => Promise<CheckoutResult | null>;
  revalidateCart: () => Promise<CartResponse | null>;
  resetCart: () => void;
  clearError: () => void;

  // Actions anonymes (pour panier non authentifié)
  initAnonymousCart: (sessionId: string) => Promise<void>;
  addToAnonymousCart: (
    sessionId: string,
    data: AddToCartData,
  ) => Promise<CartResponse | null>;
  updateAnonymousCartItem: (
    sessionId: string,
    itemId: string,
    data: UpdateCartItemData,
  ) => Promise<CartResponse | null>;
  removeFromAnonymousCart: (
    sessionId: string,
    itemId: string,
  ) => Promise<CartResponse | null>;
  clearAnonymousCart: (sessionId: string) => Promise<CartResponse | null>;
  mergeCarts: (sessionId: string) => Promise<void>;

  /** WebSocket (WsProvider) */
  handleCartUpdated: (payload: { userId: string; cart?: unknown }) => void;
  handleCartCleared: (payload: { userId: string }) => void;
  handleCartRefresh: () => void;
}

const initialState = {
  cart: null,
  isLoading: false,
  error: null,
  isCheckingOut: false,
};

export const useCartStore = create<CartStoreState>()((set, get) => ({
  ...initialState,

  // ==================== ACTIONS AUTHENTIFIÉES ====================

  // stores/cart.store.ts - Modifiez fetchCart
  fetchCart: async () => {
    set({ isLoading: true, error: null });
    try {
      // Vérifier si l'utilisateur est authentifié
      const { isAuthenticated } = useAuthStore.getState();

      let cart;
      if (isAuthenticated) {
        cart = await cartService.getCart(); // Route authentifiée
      } else {
        const sessionId = getOrCreateSessionId();
        cart = await cartService.getAnonymousCart(sessionId); // Route anonyme
      }

      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  addToCart: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.addToCart(data);
      //  IMPORTANT : Mettre à jour l'état immédiatement
      set({ cart, isLoading: false });

      //  Optionnel : Déclencher un événement pour notifier les composants
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cart-updated", { detail: cart }));
      }

      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateCartItem: async (itemId, data) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.updateCartItem(itemId, data);
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  removeFromCart: async (itemId) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.removeFromCart(itemId);
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  clearCart: async () => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.clearCart();
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  checkout: async () => {
    set({ isCheckingOut: true, error: null });
    try {
      const result = await cartService.checkout();
      set({ cart: null, isCheckingOut: false });
      return result;
    } catch (error) {
      set({
        isCheckingOut: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  revalidateCart: async () => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.revalidateCart();
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== ACTIONS ANONYMES ====================

  initAnonymousCart: async (sessionId) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.getAnonymousCart(sessionId);
      set({ cart, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  addToAnonymousCart: async (sessionId, data) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.addToAnonymousCart(sessionId, data);
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateAnonymousCartItem: async (sessionId, itemId, data) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.updateAnonymousCartItem(
        sessionId,
        itemId,
        data,
      );
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  removeFromAnonymousCart: async (sessionId, itemId) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.removeFromAnonymousCart(sessionId, itemId);
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  clearAnonymousCart: async (sessionId) => {
    set({ isLoading: true, error: null });
    try {
      const cart = await cartService.clearAnonymousCart(sessionId);
      set({ cart, isLoading: false });
      return cart;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  mergeCarts: async (sessionId) => {
    set({ isLoading: true, error: null });
    try {
      const { cart } = await cartService.mergeCarts(sessionId);
      set({ cart, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== UTILS ====================

  resetCart: () => {
    set(initialState);
  },

  clearError: () => {
    set({ error: null });
  },

  handleCartUpdated: (payload) => {
    console.log("Cart updated via WS:", payload);
    if (payload.cart) {
      set({ cart: payload.cart as CartResponse });
      return;
    }
    setTimeout(() => {
      void get().fetchCart();
    }, 100);
  },

  handleCartCleared: () => {
    set({ cart: null });
  },

  handleCartRefresh: () => {
    void get().fetchCart();
  },
}));
