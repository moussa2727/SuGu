/**
 * Hook de gestion des tags
 * Intégration avec le service tags et le store Zustand
 */
import { useCallback, useState, useEffect } from 'react';
import { tagsService } from '@/src/services/tags.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useTagsStore } from '@/src/stores/tagsStore';
import {
  Tag,
  CreateTagData,
  UpdateTagData,
  TagQuery,
} from '@/src/types/tags.types';
import { formatZodErrors } from '@/src/utils/zod.utils';
import {
  createTagSchema,
  updateTagSchema,
  tagQuerySchema,
} from '@/src/validators/tags/tags.validator';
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

interface UseTagsReturn {
  // État
  tags: Tag[];
  isLoading: boolean;
  error: string | null;

  // Vérifications de rôle
  isAdmin: boolean;
  canManageTags: boolean;

  // Actions CRUD
  createTag: (data: CreateTagData) => Promise<MutationResult<Tag>>;
  updateTag: (id: string, data: UpdateTagData) => Promise<MutationResult<Tag>>;
  deleteTag: (id: string) => Promise<MutationResult<void>>;

  // Actions de récupération
  fetchTags: (query?: TagQuery) => Promise<void>;
  fetchTag: (id: string) => Promise<MutationResult<Tag>>;
  fetchTagBySlug: (slug: string) => Promise<MutationResult<Tag>>;

  // Actions Product-Tag
  addTagToProduct: (
    productId: string,
    tagId: string
  ) => Promise<MutationResult<any>>;
  removeTagFromProduct: (
    productId: string,
    tagId: string
  ) => Promise<MutationResult<void>>;
  fetchProductTags: (productId: string) => Promise<MutationResult<Tag[]>>;

  // Utilitaires
  clearError: () => void;
  reset: () => void;
}

// ============================================================================
// Hook principal
// ============================================================================

export const useTags = (): UseTagsReturn => {
  const {
    tags,
    isLoading,
    error,
    setTags,
    setLoading,
    setError,
    clearError: clearStoreError,
    reset: resetStore,
  } = useTagsStore();

  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';
  const canManageTags = isAdmin;

  // ============================================================================
  // Actions CRUD
  // ============================================================================

  const createTag = useCallback(
    async (data: CreateTagData): Promise<MutationResult<Tag>> => {
      if (!canManageTags) {
        return { success: false, error: 'Accès réservé aux administrateurs' };
      }

      try {
        // Validation Zod
        const validatedData = createTagSchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await tagsService.create(validatedData);

        if (response.success && response.data) {
          // Mettre à jour le store
          setTags([response.data, ...tags]);

          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la création';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        if (error instanceof ZodError) {
          const validationErrors = formatZodErrors(error);
          return { success: false, validationErrors };
        }

        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [tags, setTags, setLoading, setError, clearStoreError]
  );

  const updateTag = useCallback(
    async (id: string, data: UpdateTagData): Promise<MutationResult<Tag>> => {
      if (!canManageTags) {
        return { success: false, error: 'Accès réservé aux administrateurs' };
      }

      try {
        // Validation Zod
        const validatedData = updateTagSchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await tagsService.update(id, validatedData);

        if (response.success && response.data) {
          // Mettre à jour le store
          const updatedTags = tags.map(tag =>
            tag.id === id ? response.data! : tag
          );
          setTags(updatedTags);

          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la mise à jour';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        if (error instanceof ZodError) {
          const validationErrors = formatZodErrors(error);
          return { success: false, validationErrors };
        }

        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [tags, setTags, setLoading, setError, clearStoreError]
  );

  const deleteTag = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!canManageTags) {
        return { success: false, error: 'Accès réservé aux administrateurs' };
      }

      try {
        setLoading(true);
        clearStoreError();

        const response = await tagsService.remove(id);

        if (response.success) {
          // Retirer du store
          const filteredTags = tags.filter(tag => tag.id !== id);
          setTags(filteredTags);

          return { success: true };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la suppression';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [tags, setTags, setLoading, setError, clearStoreError]
  );

  // ============================================================================
  // Actions de récupération
  // ============================================================================

  const fetchTags = useCallback(
    async (query?: TagQuery): Promise<void> => {
      try {
        // Validation de la query si fournie
        if (query) {
          tagQuerySchema.parse(query);
        }

        setLoading(true);
        clearStoreError();

        const response = await tagsService.findAll(query);

        if (response.success && response.data) {
          setTags(response.data);
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors du chargement';
          setError(errorMessage);
        }
      } catch (error) {
        if (error instanceof ZodError) {
          const errorMessage = 'Paramètres de requête invalides';
          setError(errorMessage);
        } else {
          const errorMessage =
            error instanceof Error ? error.message : 'Erreur inconnue';
          setError(errorMessage);
        }
      } finally {
        setLoading(false);
      }
    },
    [setTags, setLoading, setError, clearStoreError]
  );

  const fetchTag = useCallback(
    async (id: string): Promise<MutationResult<Tag>> => {
      try {
        const response = await tagsService.findOne(id);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage = response.error?.message || 'Tag non trouvé';
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        return { success: false, error: errorMessage };
      }
    },
    []
  );

  const fetchTagBySlug = useCallback(
    async (slug: string): Promise<MutationResult<Tag>> => {
      try {
        const response = await tagsService.findBySlug(slug);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage = response.error?.message || 'Tag non trouvé';
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        return { success: false, error: errorMessage };
      }
    },
    []
  );

  // ============================================================================
  // Actions Product-Tag
  // ============================================================================

  const addTagToProduct = useCallback(
    async (productId: string, tagId: string): Promise<MutationResult<any>> => {
      try {
        setLoading(true);
        clearStoreError();

        const response = await tagsService.addTagToProduct(productId, tagId);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || "Erreur lors de l'ajout du tag";
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  const removeTagFromProduct = useCallback(
    async (productId: string, tagId: string): Promise<MutationResult<void>> => {
      try {
        setLoading(true);
        clearStoreError();

        const response = await tagsService.removeTagFromProduct(
          productId,
          tagId
        );

        if (response.success) {
          return { success: true };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors de la suppression du tag';
          setError(errorMessage);
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  const fetchProductTags = useCallback(
    async (productId: string): Promise<MutationResult<Tag[]>> => {
      try {
        const response = await tagsService.getProductTags(productId);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        } else {
          const errorMessage =
            response.error?.message || 'Erreur lors du chargement des tags';
          return { success: false, error: errorMessage };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Erreur inconnue';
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
    tags,
    isLoading,
    error,

    // Vérifications de rôle
    isAdmin,
    canManageTags,

    // Actions CRUD
    createTag,
    updateTag,
    deleteTag,

    // Actions de récupération
    fetchTags,
    fetchTag,
    fetchTagBySlug,

    // Actions Product-Tag
    addTagToProduct,
    removeTagFromProduct,
    fetchProductTags,

    // Utilitaires
    clearError,
    reset,
  };
};
