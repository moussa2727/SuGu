// components/home/ProductList.tsx (modifié)
"use client";

import { useEffect } from "react";
import ProductCard from "./ProductCard";
import { Search } from "lucide-react";
import { useMemo } from "react";
import { useProductStore } from "@/src/stores/product.store";

interface ProductListProps {
  searchQuery?: string;
  categoryId?: string;
  sortBy?: "price_asc" | "price_desc" | "name_asc" | "name_desc" | "rating";
}

export default function ProductList({
  searchQuery = "",
  categoryId,
  sortBy = "name_asc",
}: ProductListProps) {
  const {
    products: productsData,
    isLoading,
    fetchProducts,
  } = useProductStore();

  // Charger les produits au montage
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...productsData];

    // Filtre par recherche texte
    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          (p.reference && p.reference.toLowerCase().includes(query)) ||
          (p.description && p.description.toLowerCase().includes(query)),
      );
    }

    // Filtre par catégorie
    if (categoryId && categoryId !== "") {
      filtered = filtered.filter((p) => p.categoryId === categoryId);
    }

    // Tri
    switch (sortBy) {
      case "price_asc":
        filtered.sort(
          (a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price),
        );
        break;
      case "price_desc":
        filtered.sort(
          (a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price),
        );
        break;
      case "name_asc":
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name_desc":
        filtered.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "rating":
        filtered.sort((a, b) => b.averageRating - a.averageRating);
        break;
      default:
        filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  }, [productsData, searchQuery, categoryId, sortBy]);

  // État de chargement
  if (isLoading && productsData.length === 0) {
    return (
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-xl h-48 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (filteredAndSortedProducts.length === 0) {
    return (
      <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
        <div className="text-6xl mb-4">
          <Search className="w-16 h-16 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">
          Aucun produit trouvé
        </h3>
        <p className="text-muted-foreground mb-4">
          {searchQuery || categoryId
            ? `Aucun résultat pour "${searchQuery}"`
            : "Aucun produit disponible pour le moment"}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 max-w-7xl mx-auto">
      {filteredAndSortedProducts.map((product) => (
        <ProductCard key={`product-${product.id}`} product={product} />
      ))}
    </div>
  );
}
