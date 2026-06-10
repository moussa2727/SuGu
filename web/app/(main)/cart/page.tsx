"use client";

import CartItemList from "@/src/components/cart/CartItemList";
import EmptyCart from "@/src/components/cart/EmptyCart";
import OrderSummary from "@/src/components/cart/OrderSummary";
import Recommendations from "@/src/components/cart/Recommendations";
import { Button } from "@/src/components/ui/button";
import { useCart } from "@/src/hooks/useCart";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function Cart() {
  const { items, isLoading, itemCount } = useCart();

  // État de chargement
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-8" />
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-32 bg-gray-200 rounded" />
              <div className="h-32 bg-gray-200 rounded" />
            </div>
            <div className="lg:col-span-1">
              <div className="h-64 bg-gray-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Panier vide (safe check avec optional chaining)
  if (!items || items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Panier</h1>
          <p className="text-muted-foreground mt-2">
            {itemCount} {itemCount === 1 ? "produit" : "produits"} dans votre
            panier
          </p>
        </div>

        <Button
          variant="ghost"
          asChild
          className="text-muted-foreground hover:text-foreground"
        >
          <Link href="/" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Continuer les achats
          </Link>
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <CartItemList />
        </div>

        <div className="lg:col-span-1">
          <OrderSummary />
        </div>
      </div>

      <Recommendations />
    </div>
  );
}
