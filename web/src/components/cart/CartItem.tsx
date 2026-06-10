"use client";

import { Button } from "@/src/components/ui/button";
import { Separator } from "@/src/components/ui/separator";
import { useCart } from "@/src/hooks/useCart";
import { Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

interface CartItemProps {
  item: {
    id: string; // Changé de number à string
    name: string;
    price: number;
    image: string;
    quantity: number;
  };
  isLast: boolean;
}

export default function CartItem({ item, isLast }: CartItemProps) {
  const { removeFromCart, updateCartItem, isLoading } = useCart();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateQuantity = async (newQuantity: number) => {
    if (isUpdating) return;

    setIsUpdating(true);
    try {
      await updateCartItem(item.id, { quantity: newQuantity });
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la quantité", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemove = async () => {
    try {
      await removeFromCart(item.id);
    } catch (error) {
      console.error("Erreur lors de la suppression", error);
    }
  };

  // Vérifier si l'URL de l'image est valide
  const isValidImageUrl = (url: string): boolean => {
    if (!url) return false;
    const invalidDomains = ["example.com", "example.org", "example.net"];
    try {
      const urlObj = new URL(url);
      return !invalidDomains.includes(urlObj.hostname);
    } catch {
      return false;
    }
  };

  const getImageUrl = () => {
    if (!isValidImageUrl(item.image)) {
      return `/images/placeholder-product.jpg`;
    }
    return item.image;
  };

  return (
    <div>
      <div className="flex items-start gap-4">
        <div className="relative w-25 h-25">
          <Image
            src={getImageUrl()}
            alt={item.name}
            fill
            sizes="100px"
            className="rounded-lg object-cover bg-linear-to-br from-blue-50 to-white"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "/images/placeholder-product.jpg";
            }}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-4">
              <h2 className="font-semibold text-blue-800 line-clamp-2 group-hover:text-red-500 transition-colors">
                {item.name}
              </h2>
              <p className="text-sm text-blue-500 mt-1">
                {item.price.toLocaleString()} FCFA / unité
              </p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleRemove}
              disabled={isLoading}
              className="text-blue-400 hover:text-red-500 hover:bg-red-50 h-8 w-8 shrink-0 transition-all duration-200"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center border border-blue-100 rounded-lg">
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  handleUpdateQuantity(Math.max(1, item.quantity - 1))
                }
                disabled={item.quantity <= 1 || isUpdating || isLoading}
                className="h-8 w-8 rounded-r-none text-blue-600 hover:text-red-500 hover:bg-red-50 transition-all duration-200 disabled:opacity-50"
              >
                <Minus className="h-3 w-3" />
              </Button>
              <span className="px-4 py-2 min-w-12.5 text-center text-sm font-medium text-blue-800">
                {item.quantity}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleUpdateQuantity(item.quantity + 1)}
                disabled={isUpdating || isLoading}
                className="h-8 w-8 rounded-l-none text-blue-600 hover:text-red-500 hover:bg-red-50 transition-all duration-200 disabled:opacity-50"
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>

            <div className="text-right">
              <p className="text-lg font-bold text-red-500">
                {(item.price * item.quantity).toLocaleString()} FCFA
              </p>
            </div>
          </div>
        </div>
      </div>

      {!isLast && <Separator className="mt-4 bg-blue-100" />}
    </div>
  );
}
