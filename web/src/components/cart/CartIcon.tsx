// components/cart/CartIcon.tsx
"use client";

import { useCart } from "@/src/hooks/useCart";
import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export function CartIcon() {
  const { itemCount, isLoading, fetchCart, isAuthenticated } = useCart();
  const [localCount, setLocalCount] = useState(itemCount);

  // Synchroniser avec l'état global
  useEffect(() => {
    setLocalCount(itemCount);
  }, [itemCount]);

  // Rafraîchir le panier à l'authentification
  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  //  Écouter les événements de mise à jour du panier
  useEffect(() => {
    const handleCartUpdate = (event: CustomEvent) => {
      const cart = event.detail;
      if (cart?.totalItems !== undefined) {
        setLocalCount(cart.totalItems);
      } else {
        fetchCart(); // Fallback
      }
    };

    window.addEventListener("cart-updated", handleCartUpdate as EventListener);
    return () => {
      window.removeEventListener(
        "cart-updated",
        handleCartUpdate as EventListener,
      );
    };
  }, [fetchCart]);

  if (isLoading) {
    return <div className="w-8 h-8 animate-pulse bg-gray-200 rounded-full" />;
  }

  return (
    <Link
      href="/cart"
      className="relative inline-flex p-1.5 sm:p-2 rounded-full hover:bg-blue-50 transition-colors group"
    >
      <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6 text-blue-500 group-hover:text-blue-600 transition-colors" />

      {localCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-4.5 h-4.5 flex items-center justify-center px-1">
          {localCount > 99 ? "99+" : localCount}
        </span>
      )}
    </Link>
  );
}
