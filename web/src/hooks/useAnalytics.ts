/**
 * Hook de gestion des analytics/statistiques
 * Intégration avec Zustand store et validation Zod
 */
import { useCallback, useState } from 'react';
import { analyticsService } from '@/src/services/analytics.service';
import { useAnalyticsStore } from '@/src/stores/analyticsStore';
import { useAuthStore } from '@/src/stores/authStore';
import {
  DashboardStats,
  SalesReport,
  TopProduct,
  ManagerStats,
  SalesReportQuery,
  TopProductsQuery,
  ManagerDashboardStats,
  ManagerDashboardQuery,
  RevenueCalculation,
  ExportManagerDataRequest,
  ExportManagerDataResponse,
} from '@/src/types/analytics.types';
import {
  salesReportQuerySchema,
  topProductsQuerySchema,
} from '@/src/validators/analytics';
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
// Hook useAnalytics
// ============================================================================

export function useAnalytics() {
  const store = useAnalyticsStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canViewAnalytics = isAdmin || isManager;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Récupérer les statistiques du dashboard
  // -------------------------------------------------------------------------
  const getDashboardStats = useCallback(async (): Promise<
    MutationResult<DashboardStats>
  > => {
    if (!canViewAnalytics) {
      return { error: 'Accès réservé aux administrateurs et gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await analyticsService.getDashboardStats();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setDashboard(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [canViewAnalytics, store, clearError]);

  // -------------------------------------------------------------------------
  // Récupérer le rapport de ventes
  // -------------------------------------------------------------------------
  const getSalesReport = useCallback(
    async (
      query?: SalesReportQuery
    ): Promise<MutationResult<SalesReport[]>> => {
      if (!canViewAnalytics) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = salesReportQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await analyticsService.getSalesReport(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSalesReport(response.data);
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
    [canViewAnalytics, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer les top produits
  // -------------------------------------------------------------------------
  const getTopProducts = useCallback(
    async (query?: TopProductsQuery): Promise<MutationResult<TopProduct[]>> => {
      if (!canViewAnalytics) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = topProductsQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await analyticsService.getTopProducts(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setTopProducts(response.data);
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
    [canViewAnalytics, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer les statistiques des managers
  // -------------------------------------------------------------------------
  const getManagerStats = useCallback(async (): Promise<
    MutationResult<ManagerStats[]>
  > => {
    if (!isAdmin) {
      return { error: 'Accès réservé aux administrateurs' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await analyticsService.getManagerStats();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setManagerStats(response.data);
      }

      return { data: response.data };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, store, clearError]);

  // -------------------------------------------------------------------------
  // Récupérer le dashboard d'un manager spécifique
  // -------------------------------------------------------------------------
  const getManagerDashboard = useCallback(
    async (
      managerId: string,
      query?: ManagerDashboardQuery
    ): Promise<MutationResult<ManagerDashboardStats>> => {
      if (!canViewAnalytics) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await analyticsService.getManagerDashboard(
          managerId,
          query
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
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
    [canViewAnalytics, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer les calculs de revenus d'un manager
  // -------------------------------------------------------------------------
  const getRevenueCalculation = useCallback(
    async (
      managerId: string,
      query?: ManagerDashboardQuery
    ): Promise<MutationResult<RevenueCalculation>> => {
      if (!canViewAnalytics) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await analyticsService.getRevenueCalculation(
          managerId,
          query
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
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
    [canViewAnalytics, clearError]
  );

  // -------------------------------------------------------------------------
  // Exporter les données d'un manager
  // -------------------------------------------------------------------------
  const exportManagerData = useCallback(
    async (
      data: ExportManagerDataRequest
    ): Promise<MutationResult<ExportManagerDataResponse>> => {
      if (!canViewAnalytics) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await analyticsService.exportManagerData(data);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'export");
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
    [canViewAnalytics, clearError]
  );

  // -------------------------------------------------------------------------
  // Rafraîchir toutes les données
  // -------------------------------------------------------------------------
  const refreshAll = useCallback(async (): Promise<void> => {
    if (!canViewAnalytics) return;

    setIsLoading(true);
    clearError();

    try {
      await Promise.all([
        getDashboardStats(),
        getSalesReport(),
        getTopProducts(),
        ...(isAdmin ? [getManagerStats()] : []),
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [
    canViewAnalytics,
    isAdmin,
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getManagerStats,
    clearError,
  ]);

  return {
    // État du store
    dashboard: store.dashboard,
    salesReport: store.salesReport,
    topProducts: store.topProducts,
    managerStats: store.managerStats,
    lastUpdated: store.lastUpdated,

    // État local
    isLoading,
    error,
    isAuthenticated,
    isAdmin,
    isManager,
    canViewAnalytics,

    // Actions
    getDashboardStats,
    getSalesReport,
    getTopProducts,
    getManagerStats,
    getManagerDashboard,
    getRevenueCalculation,
    exportManagerData,
    refreshAll,
    clearError,
  };
}
