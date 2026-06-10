// ============================================================================
// HOOK - CART
// ============================================================================
// hooks/useCart.ts
import { useCallback, useEffect } from "react";
import { useAuthStore } from "@/src/stores/auth.store";
import { useCartStore } from "@/src/stores/cart.store";
import type { AddToCartData, UpdateCartItemData } from "@/src/types/cart";
import { getOrCreateSessionId } from "@/src/utils/session";
import { useCartWs } from "./useWs";

export const useCart = () => {
  const {
    cart,
    isLoading,
    error,
    isCheckingOut,
    fetchCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    checkout,
    revalidateCart,
    resetCart,
    clearError,
    // Actions anonymes
    initAnonymousCart,
    addToAnonymousCart,
    updateAnonymousCartItem,
    removeFromAnonymousCart,
    clearAnonymousCart,
    mergeCarts,
  } = useCartStore();

  const { isAuthenticated } = useAuthStore();
  const { isConnected } = useCartWs();

  // Auto-initialisation du panier anonyme si non authentifié
  useEffect(() => {
    if (!isAuthenticated) {
      const sessionId = getOrCreateSessionId();
      initAnonymousCart(sessionId);
    }
  }, [isAuthenticated, initAnonymousCart]);

  // Charger le panier authentifié si connecté
  useEffect(() => {
    if (isAuthenticated && isConnected) {
      fetchCart();
    }
  }, [isAuthenticated, isConnected, fetchCart]);

  const handleAddToCart = useCallback(
    async (data: AddToCartData) => {
      if (isAuthenticated) {
        return await addToCart(data);
      } else {
        const sessionId = getOrCreateSessionId();
        return await addToAnonymousCart(sessionId, data);
      }
    },
    [isAuthenticated, addToCart, addToAnonymousCart],
  );

  const handleUpdateCartItem = useCallback(
    async (itemId: string, data: UpdateCartItemData) => {
      if (isAuthenticated) {
        return await updateCartItem(itemId, data);
      } else {
        const sessionId = getOrCreateSessionId();
        return await updateAnonymousCartItem(sessionId, itemId, data);
      }
    },
    [isAuthenticated, updateCartItem, updateAnonymousCartItem],
  );

  const handleRemoveFromCart = useCallback(
    async (itemId: string) => {
      if (isAuthenticated) {
        return await removeFromCart(itemId);
      } else {
        const sessionId = getOrCreateSessionId();
        return await removeFromAnonymousCart(sessionId, itemId);
      }
    },
    [isAuthenticated, removeFromCart, removeFromAnonymousCart],
  );

  const handleClearCart = useCallback(async () => {
    if (isAuthenticated) {
      return await clearCart();
    } else {
      const sessionId = getOrCreateSessionId();
      return await clearAnonymousCart(sessionId);
    }
  }, [isAuthenticated, clearCart, clearAnonymousCart]);

  const handleCheckout = useCallback(async () => {
    return await checkout();
  }, [checkout]);

  const handleRevalidate = useCallback(async () => {
    return await revalidateCart();
  }, [revalidateCart]);

  const handleMergeCarts = useCallback(async () => {
    const sessionId = localStorage.getItem("anonymous_session_id");
    if (sessionId && isAuthenticated) {
      await mergeCarts(sessionId);
      localStorage.removeItem("anonymous_session_id");
    }
  }, [isAuthenticated, mergeCarts]);

  // Calcul des totaux
  const itemCount = cart?.totalItems ?? 0;
  const totalAmount = cart?.totalAmount ?? 0;

  return {
    // State
    cart,
    items: cart?.items ?? [],
    itemCount,
    totalAmount,
    isLoading,
    error,
    isCheckingOut,
    isAuthenticated,
    // Actions intelligentes (auto switch auth/anonymous)
    addToCart: handleAddToCart,
    updateCartItem: handleUpdateCartItem,
    removeFromCart: handleRemoveFromCart,
    clearCart: handleClearCart,
    fetchCart,
    checkout: handleCheckout,
    revalidateCart: handleRevalidate,
    mergeCarts: handleMergeCarts,
    // Actions forcées (utiles pour cas particuliers)
    forceAddToAnonymousCart: addToAnonymousCart,
    forceAddToAuthenticatedCart: addToCart,
    // Utils
    resetCart,
    clearError,
  };
};
