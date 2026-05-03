/**
 * Hook de gestion des produits
 * Intégration avec Zustand store et validation Zod
 */
import { useCallback, useState } from 'react';
import { productsService } from '@/src/services/products.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useProductsStore } from '@/src/stores/productsStore';
import {
  CreateProductData,
  UpdateProductData,
  UpdateStockData,
  UpdateProductStatusData,
  ProductQuery,
  SearchProductsQuery,
  FilterProductsQuery,
  ProductResponse,
  ProductListResponse,
  ProductDetailResponse,
  ManagerProductsSummary,
  ProductDashboard,
  ManagerDeactivationResult,
  CheckAvailabilityResult,
  PaginatedStockAlertResponse,
} from '@/src/types/products.types';
import {
  createProductSchema,
  updateProductSchema,
  updateStockSchema,
  updateProductStatusSchema,
  productQuerySchema,
} from '@/src/validators/products';
import { ZodError } from 'zod';

// ============================================================================
// Helper pour formater les erreurs Zod
// ============================================================================

function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map(issue => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

interface MutationResult<T = unknown> {
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Hook useProducts
// ============================================================================

export function useProducts() {
  const store = useProductsStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canManageProducts = isAdmin || isManager;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Créer un produit
  // -------------------------------------------------------------------------
  const createProduct = useCallback(
    async (
      data: CreateProductData
    ): Promise<MutationResult<ProductResponse>> => {
      if (!canManageProducts) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = createProductSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de création invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await productsService.createProduct(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la création');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.addProduct(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageProducts, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer tous les produits
  // -------------------------------------------------------------------------
  const fetchProducts = useCallback(
    async (
      query?: ProductQuery
    ): Promise<MutationResult<ProductListResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const validationResult = productQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await productsService.getAllProducts(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setProducts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer un produit par ID
  // -------------------------------------------------------------------------
  const getProduct = useCallback(
    async (id: string): Promise<MutationResult<ProductDetailResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getProductById(id);

        if (!response.success) {
          setError(response.error?.message || 'Produit non trouvé');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSelectedProduct(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour un produit
  // -------------------------------------------------------------------------
  const updateProduct = useCallback(
    async (
      id: string,
      data: UpdateProductData
    ): Promise<MutationResult<ProductResponse>> => {
      if (!canManageProducts) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateProductSchema.safeParse({ ...data, id });

        if (!validationResult.success) {
          return {
            error: 'Données de mise à jour invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await productsService.updateProduct(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateProduct(id, response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageProducts, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Supprimer un produit
  // -------------------------------------------------------------------------
  const deleteProduct = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!canManageProducts) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.deleteProduct(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        store.removeProduct(id);

        return {};
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageProducts, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour le stock
  // -------------------------------------------------------------------------
  const updateStock = useCallback(
    async (
      id: string,
      data: UpdateStockData
    ): Promise<MutationResult<ProductResponse>> => {
      if (!canManageProducts) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateStockSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de stock invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await productsService.updateStock(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du stock'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateProductStock(id, response.data.stockQuantity);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageProducts, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Changer le statut d'un produit
  // -------------------------------------------------------------------------
  const updateProductStatus = useCallback(
    async (
      id: string,
      data: UpdateProductStatusData
    ): Promise<MutationResult<ProductResponse>> => {
      if (!canManageProducts) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateProductStatusSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de statut invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await productsService.updateProductStatus(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la mise à jour du statut'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateProduct(id, { isActive: data.isActive });
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageProducts, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer mes produits (Manager)
  // -------------------------------------------------------------------------
  const getMyProducts = useCallback(
    async (
      query?: ProductQuery
    ): Promise<MutationResult<ProductListResponse>> => {
      if (!isManager) {
        return { error: 'Accès réservé aux gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getAllProducts(query);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setMyProducts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isManager, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer le résumé des produits (Manager)
  // -------------------------------------------------------------------------
  const getManagerSummary = useCallback(async (): Promise<
    MutationResult<ManagerProductsSummary>
  > => {
    if (!isManager) {
      return { error: 'Accès réservé aux gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await productsService.getManagerProducts();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        // Convertir ProductResponse[] en ManagerProductsSummary
        const summary: ManagerProductsSummary = {
          totalProducts: response.data.length,
          activeProducts: response.data.filter(p => p.isActive).length,
          inactiveProducts: response.data.filter(p => !p.isActive).length,
          lowStockProducts: response.data.filter(
            p => (p.stockQuantity || 0) < 10
          ).length,
          outOfStockProducts: response.data.filter(
            p => (p.stockQuantity || 0) === 0
          ).length,
          totalValue: response.data.reduce((sum, p) => sum + (p.price || 0), 0),
        };
        store.setManagerSummary(summary);
      }

      return {
        data: response.data
          ? ({
              totalProducts: response.data.length,
              activeProducts: response.data.filter(p => p.isActive).length,
              inactiveProducts: response.data.filter(p => !p.isActive).length,
              lowStockProducts: response.data.filter(
                p => (p.stockQuantity || 0) < 10
              ).length,
              outOfStockProducts: response.data.filter(
                p => (p.stockQuantity || 0) === 0
              ).length,
              totalValue: response.data.reduce(
                (sum, p) => sum + (p.price || 0),
                0
              ),
            } as ManagerProductsSummary)
          : undefined,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isManager, store, clearError]);

  // -------------------------------------------------------------------------
  // Rechercher des produits
  // -------------------------------------------------------------------------
  const searchProducts = useCallback(
    async (
      query: SearchProductsQuery
    ): Promise<MutationResult<ProductListResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getAllProducts(query);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la recherche');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setProducts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Filtrer des produits
  // -------------------------------------------------------------------------
  const filterProducts = useCallback(
    async (
      filters: FilterProductsQuery
    ): Promise<MutationResult<ProductListResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getAllProducts(filters);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors du filtrage');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setProducts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [store, clearError]
  );

  // -------------------------------------------------------------------------
  // Upload image produit
  // -------------------------------------------------------------------------
  const uploadProductImage = useCallback(
    async (
      file: File,
      productId?: string
    ): Promise<MutationResult<{ url: string }>> => {
      if (!canManageProducts) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.uploadProductImage(
          productId || '',
          file || ('' as string)
        );

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'upload");
          return { error: response.error?.message };
        }

        return { data: { url: response.data?.url || '' } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageProducts, clearError]
  );

  // -------------------------------------------------------------------------
  // Manager Routes
  // -------------------------------------------------------------------------
  const getManagerDashboard = useCallback(async (): Promise<
    MutationResult<ProductDashboard>
  > => {
    if (!isManager) {
      return { error: 'Accès réservé aux gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await productsService.getManagerDashboard();

      if (!response.success) {
        setError(
          response.error?.message ||
            'Erreur lors de la récupération du dashboard'
        );
        return { error: response.error?.message };
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isManager, clearError]);

  const getManagerStats = useCallback(async (): Promise<
    MutationResult<ManagerProductsSummary>
  > => {
    if (!isManager) {
      return { error: 'Accès réservé aux gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await productsService.getManagerStats();

      if (!response.success) {
        setError(
          response.error?.message ||
            'Erreur lors de la récupération des statistiques'
        );
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setManagerSummary(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isManager, store, clearError]);

  const getManagerProducts = useCallback(
    async (
      includeInactive?: boolean
    ): Promise<MutationResult<ProductResponse[]>> => {
      if (!isManager) {
        return { error: 'Accès réservé aux gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response =
          await productsService.getManagerProducts(includeInactive);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des produits'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setMyProducts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isManager, store, clearError]
  );

  const getManagerAlerts = useCallback(
    async (
      threshold?: number
    ): Promise<MutationResult<PaginatedStockAlertResponse>> => {
      if (!isManager) {
        return { error: 'Accès réservé aux gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getManagerAlerts(threshold);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des alertes'
          );
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setStockAlerts(response.data);
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isManager, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Admin Routes
  // -------------------------------------------------------------------------
  const getProductsByManager = useCallback(
    async (
      managerId: string,
      includeInactive?: boolean
    ): Promise<MutationResult<ProductResponse[]>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getProductsByManager(
          managerId,
          includeInactive
        );

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des produits'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, clearError]
  );

  const deactivateManagerProducts = useCallback(
    async (
      managerId: string
    ): Promise<MutationResult<ManagerDeactivationResult>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response =
          await productsService.deactivateManagerProducts(managerId);

        if (!response.success) {
          setError(
            response.error?.message || 'Erreur lors de la désactivation'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, clearError]
  );

  const reactivateManagerProducts = useCallback(
    async (
      managerId: string
    ): Promise<MutationResult<ManagerDeactivationResult>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response =
          await productsService.reactivateManagerProducts(managerId);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la réactivation');
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, clearError]
  );

  const getGlobalLowStockAlerts = useCallback(
    async (
      threshold?: number
    ): Promise<MutationResult<PaginatedStockAlertResponse>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response =
          await productsService.getGlobalLowStockAlerts(threshold);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des alertes'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, clearError]
  );

  // -------------------------------------------------------------------------
  // Product Details & Availability
  // -------------------------------------------------------------------------
  const getProductDetails = useCallback(
    async (id: string): Promise<MutationResult<ProductDetailResponse>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.getProductDetails(id);

        if (!response.success) {
          setError(
            response.error?.message ||
              'Erreur lors de la récupération des détails'
          );
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
  );

  const checkAvailability = useCallback(
    async (
      id: string,
      quantity?: number
    ): Promise<MutationResult<CheckAvailabilityResult>> => {
      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.checkAvailability(id, quantity);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la vérification');
          return { error: response.error?.message };
        }

        return { data: response.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [clearError]
  );

  // -------------------------------------------------------------------------
  // Hard Delete (Admin only)
  // -------------------------------------------------------------------------
  const hardDeleteProduct = useCallback(
    async (id: string): Promise<MutationResult<void>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await productsService.hardDeleteProduct(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        store.removeProduct(id);
        return { data: undefined };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, store, clearError]
  );

  return {
    // État du store
    products: store.products,
    total: store.total,
    page: store.page,
    limit: store.limit,
    totalPages: store.totalPages,
    selectedProduct: store.selectedProduct,
    myProducts: store.myProducts,
    myProductsTotal: store.myProductsTotal,
    managerSummary: store.managerSummary,
    stockAlerts: store.stockAlerts,

    // État local
    isLoading,
    error,
    isAdmin,
    isManager,
    canManageProducts,

    // Actions CRUD
    createProduct,
    fetchProducts,
    getProduct,
    updateProduct,
    deleteProduct,
    updateStock,
    updateProductStatus,

    // Manager Routes
    getManagerDashboard,
    getManagerStats,
    getManagerProducts,
    getManagerAlerts,

    // Admin Routes
    getProductsByManager,
    deactivateManagerProducts,
    reactivateManagerProducts,
    getGlobalLowStockAlerts,
    hardDeleteProduct,

    // Product Details & Availability
    getProductDetails,
    checkAvailability,

    // Legacy & Other
    getMyProducts,
    getManagerSummary,
    searchProducts,
    filterProducts,
    uploadProductImage,
    setSelectedProduct: store.setSelectedProduct,
    clearError,
  };
}
