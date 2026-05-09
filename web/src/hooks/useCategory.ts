  
// ============================================================================
// HOOKS - CATEGORIES
// ============================================================================
// hooks/useCategory.ts

import { useCategoryStore } from '@/stores/category.store';
import { useCallback } from 'react';
import type { CreateCategoryData, UpdateCategoryData, ReorderCategoryData } from '@/types/category';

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
    reorderCategories,
    reorderCategory,
    deleteCategory,
    setSelectedCategory,
    clearError,
    reset,
  } = useCategoryStore();

  const handleCreateCategory = useCallback(async (data: CreateCategoryData) => {
    return await createCategory(data);
  }, [createCategory]);

  const handleUpdateCategory = useCallback(async (id: string, data: UpdateCategoryData) => {
    return await updateCategory(id, data);
  }, [updateCategory]);

  const handleReorderCategories = useCallback(async (orders: ReorderCategoryData[]) => {
    return await reorderCategories(orders);
  }, [reorderCategories]);

  const handleDeleteCategory = useCallback(async (id: string) => {
    return await deleteCategory(id);
  }, [deleteCategory]);

  return {
    // State
    categories,
    categoryTree,
    fullCategoryTree,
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
    reorderCategories: handleReorderCategories,
    reorderCategory,
    deleteCategory: handleDeleteCategory,
    // Utils
    setSelectedCategory,
    clearError,
    reset,
  };
};