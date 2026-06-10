"use client";

import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { useCart } from "@/src/hooks/useCart";
import { Trash2 } from "lucide-react";
import CartItem from "./CartItem";
import type { CartItem as CartItemType } from "@/src/types/cart";

export default function CartItemList() {
  const { items, clearCart, isLoading } = useCart();

  // Transformer les items du store vers le format attendu par CartItem
  const formattedItems = items.map((item: CartItemType) => ({
    id: item.id,
    name: item.productName,
    price: item.unitPrice,
    image: item.productImage || "/images/placeholder-product.jpg",
    quantity: item.quantity,
  }));

  if (isLoading && formattedItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Chargement du panier...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4">
                <div className="w-25 h-25 bg-gray-200 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (formattedItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Votre panier est vide</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Ajoutez des produits à votre panier pour continuer vos achats.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-lg font-semibold">
          Produits dans le panier ({formattedItems.length})
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearCart}
          className="text-muted-foreground hover:text-destructive"
          disabled={isLoading}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Vider le panier
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {formattedItems.map((item, index) => (
          <CartItem
            key={item.id}
            item={item}
            isLast={index === formattedItems.length - 1}
          />
        ))}
      </CardContent>
    </Card>
  );
}
