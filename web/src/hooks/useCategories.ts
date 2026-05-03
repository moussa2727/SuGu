/**
 * Hook de gestion des catégories
 * Intégration avec le service categories et le store Zustand
 */
import { useCallback, useState, useEffect } from 'react';
import { categoriesService } from '@/src/services/categories.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useCategoriesStore } from '@/src/stores/categoriesStore';
import {
  Category,
  CategoryTree,
  CreateCategoryData,
  UpdateCategoryData,
  CategoryQuery,
} from '@/src/types/categories.types';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryQuerySchema,
} from '@/src/validators/categories/categories.validator';
import { ZodError } from 'zod';

// ============================================================================
// Types pour les retours de mutations
// ============================================================================

interface MutationResult<T = unknown> {
  success?: boolean;
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

interface UseCategoriesReturn {
  // État
  categories: Category[];
  categoryTree: CategoryTree[];
  isLoading: boolean;
  error: string | null;

  // Vérifications de rôle
  isAdmin: boolean;
  canManageCategories: boolean;

  // Actions CRUD
  createCategory: (
    data: CreateCategoryData
  ) => Promise<MutationResult<Category>>;
  updateCategory: (
    id: string,
    data: UpdateCategoryData
  ) => Promise<MutationResult<Category>>;
  deleteCategory: (id: string) => Promise<MutationResult<void>>;
  reorderCategory: (
    id: string,
    sortOrder: number
  ) => Promise<MutationResult<Category>>;

  // Actions de récupération
  fetchCategories: (query?: CategoryQuery) => Promise<void>;
  fetchCategoryTree: () => Promise<void>;
  fetchCategory: (id: string) => Promise<MutationResult<Category>>;
  fetchCategoryBySlug: (slug: string) => Promise<MutationResult<Category>>;
  fetchSubtree: (id: string) => Promise<MutationResult<CategoryTree>>;

  // Utilitaires
  clearError: () => void;
  reset: () => void;
}

// ============================================================================
// Hook principal
// ============================================================================

export const useCategories = (): UseCategoriesReturn => {
  const {
    categories,
    categoryTree,
    isLoading,
    error,
    setCategories,
    setCategoryTree,
    setLoading,
    setError,
    clearError: clearStoreError,
    reset: resetStore,
  } = useCategoriesStore();

  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';
  const canManageCategories = isAdmin;

  // ============================================================================
  // Actions CRUD
  // ============================================================================

  const createCategory = useCallback(
    async (data: CreateCategoryData): Promise<MutationResult<Category>> => {
      if (!canManageCategories) {
        return { success: false, error: 'Accès réservé aux administrateurs' };
      }

      try {
        // Validation Zod
        const validatedData = createCategorySchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await categoriesService.create(validatedData);

        if (response.success && response.data) {
          // Mettre à jour le store
          setCategories([response.data, ...categories]);

          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la création';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        if (err instanceof ZodError) {
          const validationErrors = err.issues.map(issue => ({
            path: issue.path.join('.'),
            message: issue.message,
          }));
          return { success: false, validationErrors };
        }

        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [categories, setCategories, setLoading, setError, clearStoreError]
  );

  const updateCategory = useCallback(
    async (
      id: string,
      data: UpdateCategoryData
    ): Promise<MutationResult<Category>> => {
      if (!canManageCategories) {
        return { success: false, error: 'Accès réservé aux administrateurs' };
      }

      try {
        // Validation Zod
        const validatedData = updateCategorySchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await categoriesService.update(id, validatedData);

        if (response.success && response.data) {
          // Mettre à jour le store
          const updatedCategories = categories.map(cat =>
            cat.id === id ? response.data! : cat
          );
          setCategories(updatedCategories);

          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la mise à jour';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        if (err instanceof ZodError) {
          const validationErrors = err.issues.map(issue => ({
            path: issue.path.join('.'),
            message: issue.message,
          }));
          return { success: false, validationErrors };
        }

        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [categories, setCategories, setLoading, setError, clearStoreError]
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!canManageCategories) {
        return { success: false, error: 'Accès réservé aux administrateurs' };
      }

      try {
        setLoading(true);
        clearStoreError();

        const response = await categoriesService.delete(id);

        if (response.success) {
          // Retirer du store
          const filteredCategories = categories.filter(cat => cat.id !== id);
          setCategories(filteredCategories);

          return { success: true };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la suppression';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [categories, setCategories, setLoading, setError, clearStoreError]
  );

  const reorderCategory = useCallback(
    async (
      id: string,
      sortOrder: number
    ): Promise<MutationResult<Category>> => {
      try {
        setLoading(true);
        clearStoreError();

        const response = await categoriesService.reorder(id, sortOrder);

        if (response.success && response.data) {
          // Mettre à jour le store
          const updatedCategories = categories.map(cat =>
            cat.id === id ? response.data! : cat
          );
          setCategories(updatedCategories);

          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors du réordonnancement';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [categories, setCategories, setLoading, setError, clearStoreError]
  );

  // ============================================================================
  // Actions de récupération
  // ============================================================================

  const fetchCategories = useCallback(
    async (query?: CategoryQuery): Promise<void> => {
      try {
        // Validation de la query si fournie
        if (query) {
          categoryQuerySchema.parse(query);
        }

        setLoading(true);
        clearStoreError();

        const response = await categoriesService.findAll(query);

        if (response.success && response.data) {
          setCategories(response.data);
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors du chargement';
          setError(errorMessage);
        }
      } catch (err) {
        if (err instanceof ZodError) {
          const errorMessage = 'Paramètres de requête invalides';
          setError(errorMessage);
        } else {
          const errorMessage =
            err instanceof Error ? err.message : 'Erreur inconnue';
          setError(errorMessage);
        }
      } finally {
        setLoading(false);
      }
    },
    [setCategories, setLoading, setError, clearStoreError]
  );

  const fetchCategoryTree = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      clearStoreError();

      const response = await categoriesService.getTree();

      if (response.success && response.data) {
        setCategoryTree(response.data);
      } else {
        const errorMessage =
          response.error?.message || "Erreur lors du chargement de l'arbre";
        setError(errorMessage);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Erreur inconnue';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [setCategoryTree, setLoading, setError, clearStoreError]);

  const fetchCategory = useCallback(
    async (id: string): Promise<MutationResult<Category>> => {
      try {
        const response = await categoriesService.findOne(id);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Catégorie non trouvée';
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        return { success: false, error: errorMessage };
      }
    },
    []
  );

  const fetchCategoryBySlug = useCallback(
    async (slug: string): Promise<MutationResult<Category>> => {
      try {
        const response = await categoriesService.findBySlug(slug);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Catégorie non trouvée';
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        return { success: false, error: errorMessage };
      }
    },
    []
  );

  const fetchSubtree = useCallback(
    async (id: string): Promise<MutationResult<CategoryTree>> => {
      try {
        const response = await categoriesService.getSubtree(id);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Sous-arbre non trouvé';
          return { success: false, error: errorMessage };
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erreur inconnue';
        return { success: false, error: errorMessage };
      }
    },
    []
  );

  // ============================================================================
  // Utilitaires
  // ============================================================================

  const clearError = useCallback(() => {
    clearStoreError();
  }, [clearStoreError]);

  const reset = useCallback(() => {
    resetStore();
  }, [resetStore]);

  return {
    // État
    categories,
    categoryTree,
    isLoading,
    error,

    // Vérifications de rôle
    isAdmin,
    canManageCategories,

    // Actions CRUD
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategory,

    // Actions de récupération
    fetchCategories,
    fetchCategoryTree,
    fetchCategory,
    fetchCategoryBySlug,
    fetchSubtree,

    // Utilitaires
    clearError,
    reset,
  };
};
