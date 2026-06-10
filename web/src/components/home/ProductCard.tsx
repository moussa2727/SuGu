"use client";

import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { useCart } from "@/src/hooks/useCart";
import { cn } from "@/src/lib/utils";
import { Check, Heart, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, memo } from "react";
import { Product } from "@/src/types/product";

interface ProductCardProps {
  product: Product;
}

function ProductCardComponent({ product }: ProductCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const { addToCart } = useCart();

  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discount !== null && product.discount > 0;
  const isOutOfStock = product.isOutOfStock || product.stockQuantity === 0;

  const getImageUrl = () => {
    if (!product.photoUrl) return "/images/placeholder-product.jpg";
    // Vérifier si l'URL est valide (pas un lien de page Unsplash)
    if (product.photoUrl.includes("unsplash.com/photos/")) {
      return "/images/placeholder-product.jpg";
    }
    return product.photoUrl;
  };

  // components/ProductCard.tsx
  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    setIsAdding(true);
    try {
      const result = await addToCart({ productId: product.id, quantity: 1 });

      //  Vérifier que l'ajout a réussi
      if (result) {
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 2000);
      }
    } catch (error) {
      console.error("Erreur lors de l'ajout au panier", error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsLiked(!isLiked);
  };

  return (
    <Card className="group overflow-hidden bg-white border border-gray-100 hover:shadow-md transition-all duration-300 rounded-lg">
      {/* Image container - ratio 1:1 plus petit */}
      <div className="relative overflow-hidden bg-gray-50">
        <Link href={`/product/${product.slug || product.id}`} className="block">
          <div className="aspect-square relative">
            {!imageError ? (
              <Image
                src={getImageUrl()}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105 p-2"
                onError={() => setImageError(true)}
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-100">
                <ShoppingCart className="h-8 w-8 text-gray-300" />
              </div>
            )}
          </div>
        </Link>

        {/* Badges */}
        {hasDiscount && (
          <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
            -{product.discount}%
          </div>
        )}
        {isOutOfStock && (
          <div className="absolute top-2 left-2 bg-gray-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
            Rupture
          </div>
        )}

        {/* Wishlist button */}
        <button
          onClick={handleToggleLike}
          className={cn(
            "absolute top-2 right-2 p-1.5 rounded-full bg-white shadow-sm transition-all",
            isLiked ? "text-red-500" : "text-gray-400 hover:text-red-400",
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", isLiked && "fill-current")} />
        </button>
      </div>

      <CardContent className="p-3 space-y-2">
        {/* Titre + Description courte */}
        <Link href={`/product/${product.slug || product.id}`}>
          <h3 className="font-medium text-gray-800 text-sm line-clamp-1 hover:text-blue-500 transition-colors">
            {product.name}
          </h3>
        </Link>

        {/* Description */}
        <p className="text-gray-400 text-xs line-clamp-2">
          {product.description?.slice(0, 60) || "Aucune description"}
        </p>

        {/* Prix */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-blue-600">
            {displayPrice.toLocaleString()} FCFA
          </span>
          {hasDiscount && (
            <span className="text-[10px] text-gray-400 line-through">
              {product.price.toLocaleString()} FCFA
            </span>
          )}
        </div>

        {/* Rating */}
        {product.averageRating > 0 && (
          <div className="flex items-center gap-1">
            <div className="flex text-yellow-400 text-[10px]">
              {"★".repeat(Math.floor(product.averageRating))}
              {"☆".repeat(5 - Math.floor(product.averageRating))}
            </div>
            <span className="text-[10px] text-gray-400">
              ({product.reviewCount})
            </span>
          </div>
        )}

        {/* Add to cart button */}
        <Button
          className={cn(
            "w-full text-xs py-1.5 h-auto",
            isOutOfStock
              ? "bg-gray-100 text-gray-400 cursor-not-allowed hover:bg-gray-100"
              : justAdded
                ? "bg-green-500 text-white hover:bg-green-600"
                : "bg-blue-500 text-white hover:bg-blue-600",
          )}
          onClick={handleAddToCart}
          disabled={isAdding || isOutOfStock}
        >
          {isAdding ? (
            <div className="flex items-center justify-center gap-1">
              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Ajout...</span>
            </div>
          ) : justAdded ? (
            <div className="flex items-center justify-center gap-1">
              <Check className="h-3 w-3" />
              <span>Ajouté !</span>
            </div>
          ) : isOutOfStock ? (
            "Indisponible"
          ) : (
            <div className="flex items-center justify-center gap-1">
              <ShoppingCart className="h-3 w-3" />
              <span>Ajouter</span>
            </div>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

export default memo(ProductCardComponent);
