"use client";

import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { useCart } from "@/src/hooks/useCart";
import { useProductStore } from "@/src/stores/product.store";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";

interface RecommendedProduct {
  id: string;
  name: string;
  price: number;
  discountPrice: number | null;
  photoUrl: string;
  slug: string;
}

export default function Recommendations() {
  const { items } = useCart();
  const { products } = useProductStore();
  const [recommendations, setRecommendations] = useState<RecommendedProduct[]>(
    [],
  );

  useEffect(() => {
    if (items.length === 0 || products.length === 0) {
      // Si panier vide, prendre les produits les plus populaires
      const popularProducts = products
        .filter((p) => p.isActive && !p.isDeleted)
        .sort((a, b) => (b.totalSold || 0) - (a.totalSold || 0))
        .slice(0, 4);
      setRecommendations(popularProducts);
      return;
    }

    // Obtenir les catégories des produits dans le panier
    const cartCategoryIds = items
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        return product?.categoryId;
      })
      .filter((id): id is string => !!id);

    // Recommander des produits de mêmes catégories, exclus ceux déjà dans le panier
    const cartProductIds = new Set(items.map((item) => item.productId));

    const recommended = products
      .filter(
        (p) =>
          p.isActive &&
          !p.isDeleted &&
          !cartProductIds.has(p.id) &&
          (cartCategoryIds.includes(p.categoryId || "") ||
            cartCategoryIds.length === 0),
      )
      .slice(0, 4);

    setRecommendations(recommended);
  }, [items, products]);

  if (recommendations.length === 0) {
    return (
      <div className="mt-16">
        <Card>
          <CardHeader>
            <CardTitle>Vous pourriez aussi aimer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                Découvrez plus de produits qui correspondent à votre style
              </p>
              <Button variant="outline" asChild>
                <Link href="/products">Parcourir les produits</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mt-16">
      <Card>
        <CardHeader>
          <CardTitle>Vous pourriez aussi aimer</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendations.map((product) => {
              const displayPrice = product.discountPrice ?? product.price;
              const hasDiscount =
                product.discountPrice !== null &&
                product.discountPrice < product.price;

              return (
                <Link
                  key={product.id}
                  href={`/product/${product.slug || product.id}`}
                  className="group block"
                >
                  <div className="rounded-lg overflow-hidden bg-white border border-blue-100 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                    <div className="aspect-square relative bg-gray-100">
                      <Image
                        src={
                          product.photoUrl || "/images/placeholder-product.jpg"
                        }
                        alt={product.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                      />
                      {hasDiscount && (
                        <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                          -
                          {Math.round(
                            ((product.price - (product.discountPrice || 0)) /
                              product.price) *
                              100,
                          )}
                          %
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <h3 className="font-semibold text-blue-800 line-clamp-1 text-sm group-hover:text-red-500 transition-colors">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-red-500 font-bold text-sm">
                          {displayPrice.toLocaleString()} FCFA
                        </span>
                        {hasDiscount && (
                          <span className="text-blue-400 line-through text-xs">
                            {product.price.toLocaleString()} FCFA
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="text-center mt-6">
            <Button variant="outline" asChild>
              <Link href="/">Voir tous les produits</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
