/**
 * Hook de gestion du stock
 * Intégration avec le service stock et le store Zustand
 */
import { useCallback } from 'react';
import { stockService } from '@/src/services/stock.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useStockStore } from '@/src/stores/stockStore';
import {
  StockMovementResponse,
  StockAlertResponse,
  StockMovementData,
  StockAdjustmentData,
  StockAlertConfigData,
  StockHistoryQuery,
  StockAlertQuery,
  StockStats,
  StockAvailability,
  BatchStockCheck,
} from '@/src/types/stock.types';
import { formatZodErrors } from '@/src/utils/zod.utils';
import {
  stockMovementSchema,
  stockAdjustmentSchema,
  stockAlertConfigSchema,
  stockHistoryQuerySchema,
  stockAlertQuerySchema,
  stockAvailabilitySchema,
  batchStockCheckSchema,
} from '@/src/validators/stock/stock.validator';
import { ZodError } from 'zod';

// ============================================================================
// Types
// ============================================================================

interface MutationResult<T = unknown> {
  success?: boolean;
  data?: T;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
}

interface UseStockReturn {
  // État
  movements: StockMovementResponse[];
  movementsMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null;
  alerts: StockAlertResponse[];
  alertsMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null;
  stats: StockStats | null;
  availability: StockAvailability | null;
  batchCheck: BatchStockCheck | null;
  isLoading: boolean;
  error: string | null;

  // Vérifications de rôle
  isAdmin: boolean;
  canManageStock: boolean;

  // Actions mouvements de stock
  addStock: (
    productId: string,
    data: StockMovementData
  ) => Promise<MutationResult<StockMovementResponse>>;
  removeStock: (
    productId: string,
    data: StockMovementData
  ) => Promise<MutationResult<StockMovementResponse>>;
  adjustStock: (
    productId: string,
    data: StockAdjustmentData
  ) => Promise<MutationResult<StockMovementResponse>>;

  // Actions historique
  fetchMovementHistory: (query?: StockHistoryQuery) => Promise<void>;
  fetchProductMovementHistory: (
    productId: string,
    query?: Omit<StockHistoryQuery, 'productId'>
  ) => Promise<void>;

  // Actions alertes
  fetchStockAlerts: (query?: StockAlertQuery) => Promise<void>;
  resolveAlert: (
    alertId: string
  ) => Promise<MutationResult<StockAlertResponse>>;
  batchResolveAlerts: () => Promise<MutationResult<{ count: number }>>;
  updateAlertConfig: (
    data: StockAlertConfigData
  ) => Promise<MutationResult<StockAlertConfigData>>;
  getAlertConfig: () => Promise<MutationResult<StockAlertConfigData>>;
  getRestockingSuggestions: () => Promise<MutationResult<any[]>>;
  getRollingInventoryList: (
    category?: 'A' | 'B' | 'C',
    limit?: number
  ) => Promise<MutationResult<any[]>>;
  getCriticalStockView: () => Promise<MutationResult<any[]>>;

  // Actions statistiques
  fetchStockStats: () => Promise<void>;

  // Actions disponibilité
  checkStockAvailability: (
    productId: string,
    quantity: number
  ) => Promise<MutationResult<StockAvailability>>;
  batchCheckStockAvailability: (
    checks: Array<{ productId: string; quantity: number }>
  ) => Promise<MutationResult<BatchStockCheck>>;

  // Utilitaires
  clearError: () => void;
  reset: () => void;
}

// ============================================================================
// Hook principal
// ============================================================================

export const useStock = (): UseStockReturn => {
  const {
    movements,
    movementsMeta,
    alerts,
    alertsMeta,
    stats,
    availability,
    batchCheck,
    isLoading,
    error,
    setMovements,
    setAlerts,
    setStats,
    setAvailability,
    setBatchCheck,
    setLoading,
    setError,
    clearError: clearStoreError,
    reset: resetStore,
  } = useStockStore();

  const { user } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canManageStock = isAdmin || isManager;

  // ==========================================================================
  // Mouvements de stock
  // ==========================================================================

  const addStock = useCallback(
    async (
      productId: string,
      data: StockMovementData
    ): Promise<MutationResult<StockMovementResponse>> => {
      try {
        const validatedData = stockMovementSchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await stockService.addStock(productId, validatedData);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ?? "Erreur lors de l'ajout de stock";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          return { success: false, validationErrors: formatZodErrors(error) };
        }
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  const removeStock = useCallback(
    async (
      productId: string,
      data: StockMovementData
    ): Promise<MutationResult<StockMovementResponse>> => {
      try {
        const validatedData = stockMovementSchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await stockService.removeStock(
          productId,
          validatedData
        );

        if (response.success && response.data) {
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ?? 'Erreur lors de la suppression de stock';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          return { success: false, validationErrors: formatZodErrors(error) };
        }
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  const adjustStock = useCallback(
    async (
      productId: string,
      data: StockAdjustmentData
    ): Promise<MutationResult<StockMovementResponse>> => {
      try {
        const validatedData = stockAdjustmentSchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await stockService.adjustStock(
          productId,
          validatedData
        );

        if (response.success && response.data) {
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ?? "Erreur lors de l'ajustement de stock";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          return { success: false, validationErrors: formatZodErrors(error) };
        }
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  // ==========================================================================
  // Historique
  // ==========================================================================

  const fetchMovementHistory = useCallback(
    async (query?: StockHistoryQuery): Promise<void> => {
      try {
        if (query) {
          stockHistoryQuerySchema.parse(query);
        }

        setLoading(true);
        clearStoreError();

        const response = await stockService.getMovementHistory(query);

        if (response.success && response.data) {
          setMovements(response.data);
        } else {
          setError(
            response.error?.message ??
              "Erreur lors du chargement de l'historique"
          );
        }
      } catch (error: unknown) {
        setError(
          error instanceof ZodError
            ? 'Paramètres de requête invalides'
            : error instanceof Error
              ? error.message
              : 'Erreur inconnue'
        );
      } finally {
        setLoading(false);
      }
    },
    [setMovements, setLoading, setError, clearStoreError]
  );

  const fetchProductMovementHistory = useCallback(
    async (
      productId: string,
      query?: Omit<StockHistoryQuery, 'productId'>
    ): Promise<void> => {
      try {
        if (query) {
          stockHistoryQuerySchema.omit({ productId: true }).parse(query);
        }

        setLoading(true);
        clearStoreError();

        const response = await stockService.getProductMovementHistory(
          productId,
          query
        );

        if (response.success && response.data) {
          setMovements(response.data);
        } else {
          setError(
            response.error?.message ??
              "Erreur lors du chargement de l'historique du produit"
          );
        }
      } catch (error: unknown) {
        setError(
          error instanceof ZodError
            ? 'Paramètres de requête invalides'
            : error instanceof Error
              ? error.message
              : 'Erreur inconnue'
        );
      } finally {
        setLoading(false);
      }
    },
    [setMovements, setLoading, setError, clearStoreError]
  );

  // ==========================================================================
  // Alertes
  // ==========================================================================

  const fetchStockAlerts = useCallback(
    async (query?: StockAlertQuery): Promise<void> => {
      try {
        if (query) {
          stockAlertQuerySchema.parse(query);
        }

        setLoading(true);
        clearStoreError();

        const response = await stockService.getStockAlerts(query);

        if (response.success && response.data) {
          setAlerts(response.data);
        } else {
          setError(
            response.error?.message ?? 'Erreur lors du chargement des alertes'
          );
        }
      } catch (error: unknown) {
        setError(
          error instanceof ZodError
            ? 'Paramètres de requête invalides'
            : error instanceof Error
              ? error.message
              : 'Erreur inconnue'
        );
      } finally {
        setLoading(false);
      }
    },
    [setAlerts, setLoading, setError, clearStoreError]
  );

  const resolveAlert = useCallback(
    async (alertId: string): Promise<MutationResult<StockAlertResponse>> => {
      try {
        setLoading(true);
        clearStoreError();

        const response = await stockService.resolveAlert(alertId);

        if (response.success && response.data) {
          const updatedAlerts = alerts.map(alert =>
            alert.id === alertId ? response.data! : alert
          );
          setAlerts({ data: updatedAlerts, meta: alertsMeta! });
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ?? "Erreur lors de la résolution de l'alerte";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [alerts, alertsMeta, setAlerts, setLoading, setError, clearStoreError]
  );

  const updateAlertConfig = useCallback(
    async (
      data: StockAlertConfigData
    ): Promise<MutationResult<StockAlertConfigData>> => {
      try {
        const validatedData = stockAlertConfigSchema.parse(data);

        setLoading(true);
        clearStoreError();

        const response = await stockService.updateAlertConfig(validatedData);

        if (response.success && response.data) {
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ??
          'Erreur lors de la mise à jour de la configuration';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          return { success: false, validationErrors: formatZodErrors(error) };
        }
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  const getAlertConfig = useCallback(async (): Promise<
    MutationResult<StockAlertConfigData>
  > => {
    try {
      setLoading(true);
      clearStoreError();

      const response = await stockService.getAlertConfig();

      if (response.success && response.data) {
        return { success: true, data: response.data };
      }

      const errorMessage =
        response.error?.message ??
        'Erreur lors du chargement de la configuration';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erreur inconnue';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, clearStoreError]);

  const batchResolveAlerts = useCallback(async (): Promise<
    MutationResult<{ count: number }>
  > => {
    try {
      setLoading(true);
      clearStoreError();

      const response = await stockService.batchResolveAlerts();

      if (response.success && response.data) {
        return { success: true, data: response.data };
      }

      const errorMessage =
        response.error?.message ?? 'Erreur lors de la résolution en lot';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erreur inconnue';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, clearStoreError]);

  const getRestockingSuggestions = useCallback(async (): Promise<
    MutationResult<any[]>
  > => {
    try {
      setLoading(true);
      clearStoreError();

      const response = await stockService.getRestockingSuggestions();

      if (response.success && response.data) {
        return { success: true, data: response.data };
      }

      const errorMessage =
        response.error?.message ?? 'Erreur lors du chargement des suggestions';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erreur inconnue';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, clearStoreError]);

  const getRollingInventoryList = useCallback(
    async (
      category?: 'A' | 'B' | 'C',
      limit?: number
    ): Promise<MutationResult<any[]>> => {
      try {
        setLoading(true);
        clearStoreError();

        const response = await stockService.getRollingInventoryList(
          category,
          limit
        );

        if (response.success && response.data) {
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ??
          "Erreur lors du chargement de l'inventaire tournant";
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setLoading, setError, clearStoreError]
  );

  const getCriticalStockView = useCallback(async (): Promise<
    MutationResult<any[]>
  > => {
    try {
      setLoading(true);
      clearStoreError();

      const response = await stockService.getCriticalStockView();

      if (response.success && response.data) {
        return { success: true, data: response.data };
      }

      const errorMessage =
        response.error?.message ??
        'Erreur lors du chargement de la vue critique';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erreur inconnue';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, clearStoreError]);

  // ==========================================================================
  // Statistiques
  // ==========================================================================

  const fetchStockStats = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      clearStoreError();

      const response = await stockService.getStockStats();

      if (response.success && response.data) {
        setStats(response.data);
      } else {
        setError(
          response.error?.message ??
            'Erreur lors du chargement des statistiques'
        );
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  }, [setStats, setLoading, setError, clearStoreError]);

  // ==========================================================================
  // Disponibilité
  // ==========================================================================

  const checkStockAvailability = useCallback(
    async (
      productId: string,
      quantity: number
    ): Promise<MutationResult<StockAvailability>> => {
      try {
        stockAvailabilitySchema.parse({ productId, quantity });

        setLoading(true);
        clearStoreError();

        const response = await stockService.checkStockAvailability(
          productId,
          quantity
        );

        if (response.success && response.data) {
          setAvailability(response.data);
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ??
          'Erreur lors de la vérification de disponibilité';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          return { success: false, validationErrors: formatZodErrors(error) };
        }
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setAvailability, setLoading, setError, clearStoreError]
  );

  const batchCheckStockAvailability = useCallback(
    async (
      checks: Array<{ productId: string; quantity: number }>
    ): Promise<MutationResult<BatchStockCheck>> => {
      try {
        batchStockCheckSchema.parse({ checks });

        setLoading(true);
        clearStoreError();

        const response = await stockService.batchCheckStockAvailability(checks);

        if (response.success && response.data) {
          setBatchCheck(response.data);
          return { success: true, data: response.data };
        }

        const errorMessage =
          response.error?.message ?? 'Erreur lors de la vérification en lot';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } catch (error: unknown) {
        if (error instanceof ZodError) {
          return { success: false, validationErrors: formatZodErrors(error) };
        }
        const msg = error instanceof Error ? error.message : 'Erreur inconnue';
        setError(msg);
        return { success: false, error: msg };
      } finally {
        setLoading(false);
      }
    },
    [setBatchCheck, setLoading, setError, clearStoreError]
  );

  // ==========================================================================
  // Utilitaires
  // ==========================================================================

  const clearError = useCallback(() => clearStoreError(), [clearStoreError]);
  const reset = useCallback(() => resetStore(), [resetStore]);

  // ==========================================================================
  // Retour
  // ==========================================================================

  return {
    // État
    movements,
    movementsMeta,
    alerts,
    alertsMeta,
    stats,
    availability,
    batchCheck,
    isLoading,
    error,

    // Vérifications de rôle
    isAdmin,
    canManageStock,

    // Actions mouvements de stock
    addStock,
    removeStock,
    adjustStock,

    // Actions historique
    fetchMovementHistory,
    fetchProductMovementHistory,

    // Actions alertes
    fetchStockAlerts,
    resolveAlert,
    batchResolveAlerts,
    updateAlertConfig,
    getAlertConfig,
    getRestockingSuggestions,
    getRollingInventoryList,
    getCriticalStockView,

    // Actions statistiques
    fetchStockStats,

    // Actions disponibilité
    checkStockAvailability,
    batchCheckStockAvailability,

    // Utilitaires
    clearError,
    reset,
  };
};
