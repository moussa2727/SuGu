// ============================================================================
// CART PROVIDER - Initialisation du panier anonyme
// ============================================================================
// components/providers/CartProvider.tsx

'use client';

import { useEffect, useRef } from 'react';
import { useCartStore } from '@/stores/cart.store';
import { getOrCreateSessionId } from '@/utils/session';
import { useAuthStore } from '@/stores/auth.store';

interface CartProviderProps {
  children: React.ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const { initAnonymousCart, mergeCarts, fetchCart } = useCartStore();
  const { isAuthenticated, user } = useAuthStore();
  const hasMerged = useRef(false);

  // Initialisation du panier anonyme au chargement
  useEffect(() => {
    const sessionId = getOrCreateSessionId();
    initAnonymousCart(sessionId);
  }, [initAnonymousCart]);

  // Fusion du panier après connexion
  useEffect(() => {
    if (isAuthenticated && user && !hasMerged.current) {
      const sessionId = localStorage.getItem('anonymous_session_id');
      if (sessionId) {
        mergeCarts(sessionId).then(() => {
          localStorage.removeItem('anonymous_session_id');
          hasMerged.current = true;
        });
      } else {
        // Si pas de sessionId, juste charger le panier utilisateur
        fetchCart();
      }
    }
  }, [isAuthenticated, user, mergeCarts, fetchCart]);

  return <>{children}</>;
}