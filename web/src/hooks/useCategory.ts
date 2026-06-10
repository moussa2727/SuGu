// hooks/useCategory.ts
import { useCallback } from "react";
import { useCategoryStore } from "@/src/stores/category.store";
import type {
  CreateCategoryData,
  UpdateCategoryData,
} from "@/src/types/category";
export const useCategory = () => {
  const {
    categories,
    categoryTree,
    fullCategoryTree,
    selectedCategory,
    isLoading,
    error,
    fetchCategories,
    fetchCategoryTree,
    fetchCategoryBySlug,
    fetchCategorySubtree,
    fetchCategoryById,
    fetchAllCategoriesForManager,
    fetchFullCategoryTree,
    createCategory,
    updateCategory,
    reorderCategoriesBulk,
    deleteCategory,
    setSelectedCategory,
    clearError,
    reset,
  } = useCategoryStore();

  // Plus d'auto-chargement ici - c'est le provider qui s'en occupe
  // Les WebSocket events sont toujours actifs pour les mises à jour

  // WS : WsProvider → category.store

  const handleCreateCategory = useCallback(
    async (data: CreateCategoryData) => {
      return await createCategory(data);
    },
    [createCategory],
  );

  const handleUpdateCategory = useCallback(
    async (id: string, data: UpdateCategoryData) => {
      return await updateCategory(id, data);
    },
    [updateCategory],
  );

  const handleDeleteCategory = useCallback(
    async (id: string) => {
      return await deleteCategory(id);
    },
    [deleteCategory],
  );

  return {
    // State - toujours garantir que ce sont des tableaux
    categories: Array.isArray(categories) ? categories : [],
    categoryTree: Array.isArray(categoryTree) ? categoryTree : [],
    fullCategoryTree: Array.isArray(fullCategoryTree) ? fullCategoryTree : [],
    selectedCategory,
    isLoading,
    error,
    // Public actions
    fetchCategories,
    fetchCategoryTree,
    fetchCategoryBySlug,
    fetchCategorySubtree,
    fetchCategoryById,
    // Manager/Admin actions
    fetchAllCategoriesForManager,
    fetchFullCategoryTree,
    // Admin actions
    createCategory: handleCreateCategory,
    updateCategory: handleUpdateCategory,
    reorderCategoriesBulk,
    deleteCategory: handleDeleteCategory,
    // Utils
    setSelectedCategory,
    clearError,
    reset,
  };
};
