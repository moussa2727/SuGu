// app/(main)/layout.tsx (ou app/layout.tsx)
"use client";

import { useEffect } from "react";
import { useProductStore } from "@/src/stores/product.store";
import { useCategoryStore } from "@/src/stores/category.store";
import { useAuthStore } from "@/src/stores/auth.store";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const fetchProducts = useProductStore((state) => state.fetchProducts);
  const fetchCategoryTree = useCategoryStore(
    (state) => state.fetchCategoryTree,
  );
  const { refreshUser } = useAuthStore();

  // Chargement initial des données
  useEffect(() => {
    // Charger les produits
    fetchProducts();

    // Charger les catégories
    fetchCategoryTree();

    // Vérifier l'authentification au chargement
    refreshUser();
  }, [fetchProducts, fetchCategoryTree, refreshUser]);

  return <>{children}</>;
}
