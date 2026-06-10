"use client";

import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Separator } from "@/src/components/ui/separator";
import { useCart } from "@/src/hooks/useCart";
import { CreditCard } from "lucide-react";
import Link from "next/link";

export default function OrderSummary() {
  const { items, isLoading } = useCart();

  // Calculs des totaux
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Frais de livraison (gratuit si commande > 50000 FCFA)
  const shipping = subtotal > 50000 ? 0 : 5000;

  // Taxe (8%)
  const tax = subtotal * 0.08;

  // Total
  const total = subtotal + shipping + tax;

  // État de chargement
  if (isLoading && items.length === 0) {
    return (
      <Card className="sticky top-4 border border-blue-100">
        <CardHeader className="bg-linear-to-br from-blue-50 to-white rounded-t-xl">
          <CardTitle className="text-lg font-semibold text-blue-800">
            Récapitulatif de la commande
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-3 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-full" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
            <Separator className="bg-blue-100" />
            <div className="h-6 bg-gray-200 rounded w-2/3" />
          </div>
          <div className="h-10 bg-gray-200 rounded w-full" />
        </CardContent>
      </Card>
    );
  }

  // Panier vide
  if (items.length === 0) {
    return (
      <Card className="sticky top-4 border border-blue-100">
        <CardHeader className="bg-linear-to-br from-blue-50 to-white rounded-t-xl">
          <CardTitle className="text-lg font-semibold text-blue-800">
            Récapitulatif de la commande
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="text-center py-6">
            <p className="text-muted-foreground">Votre panier est vide</p>
          </div>
          <Button
            size="lg"
            className="w-full bg-red-500 text-white hover:bg-red-600 shadow-sm transition-all duration-200"
            asChild
          >
            <Link href="/products">Découvrir nos produits</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="sticky top-4 border border-blue-100 hover:shadow-lg transition-all duration-300">
      <CardHeader className="bg-linear-to-br from-blue-50 to-white rounded-t-xl">
        <CardTitle className="text-lg font-semibold text-blue-800">
          Récapitulatif de la commande
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-blue-500">
              Sous-total ({itemCount} {itemCount === 1 ? "produit" : "produits"}
              )
            </span>
            <span className="font-medium text-blue-800">
              {subtotal.toLocaleString()} FCFA
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-blue-500">Livraison</span>
            <span className="font-medium">
              {shipping === 0 ? (
                <Badge
                  variant="secondary"
                  className="text-xs bg-green-100 text-green-700 hover:bg-green-100"
                >
                  Gratuit
                </Badge>
              ) : (
                <span className="text-blue-800">
                  {shipping.toLocaleString()} FCFA
                </span>
              )}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-blue-500">Taxe (8%)</span>
            <span className="font-medium text-blue-800">
              {tax.toLocaleString()} FCFA
            </span>
          </div>

          <Separator className="bg-blue-100" />

          <div className="flex justify-between pt-2">
            <span className="text-lg font-semibold text-blue-800">Total</span>
            <span className="text-lg font-bold text-red-500">
              {total.toLocaleString()} FCFA
            </span>
          </div>
        </div>

        <Button
          size="lg"
          className="w-full bg-red-500 text-white hover:bg-red-600 shadow-sm transition-all duration-200 transform active:scale-95"
          asChild
        >
          <Link href="/checkout" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Passer à la caisse
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
