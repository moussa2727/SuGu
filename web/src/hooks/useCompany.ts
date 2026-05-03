/**
 * Hook de gestion des entreprises (ManagerProfile)
 * Intégration avec Zustand store et validation Zod
 */
import { useCallback, useState } from 'react';
import { companyService } from '@/src/services/company.service';
import { useAuthStore } from '@/src/stores/authStore';
import { useCompanyStore } from '@/src/stores/companyStore';
import {
  CreateCompanyData,
  UpdateCompanyData,
  UpdateCompanyStatusData,
  CompanyQuery,
  CompanyResponse,
  CompanyListResponse,
  CompanyStats,
  StockAlertConfig,
  UpdateStockAlertConfigData,
  UploadLogoResponse,
  AlertFrequency,
} from '@/src/types/company.types';
import {
  createCompanySchema,
  updateCompanySchema,
  updateCompanyStatusSchema,
  companyQuerySchema,
  updateStockAlertConfigSchema,
} from '@/src/validators/company';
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
  message?: string;
}

// ============================================================================
// Hook useCompany
// ============================================================================

export function useCompany() {
  const store = useCompanyStore();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const isManager = user?.role === 'MANAGER';
  const canManageCompany = isAdmin || isManager;

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Créer une entreprise (ManagerProfile) - MANAGER/ADMIN only
  // -------------------------------------------------------------------------
  const createCompany = useCallback(
    async (
      data: CreateCompanyData
    ): Promise<MutationResult<CompanyResponse>> => {
      if (!canManageCompany) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = createCompanySchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de création invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await companyService.createCompany(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la création');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setMyCompany(response.data);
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
    [canManageCompany, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Récupérer toutes les entreprises (Admin only)
  // -------------------------------------------------------------------------
  const fetchAllCompanies = useCallback(
    async (
      query?: CompanyQuery
    ): Promise<MutationResult<CompanyListResponse>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = companyQuerySchema.safeParse(query || {});

        if (!validationResult.success) {
          return {
            error: 'Paramètres de requête invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await companyService.getAllCompanies(
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setCompanies({
            data: response.data,
            meta: {
              page: 1,
              limit: 10,
              total: response.data.length,
              totalPages: 1,
            },
          });
        }

        return {
          data: {
            data: response.data || [],
            meta: {
              page: 1,
              limit: 10,
              total: response.data?.length || 0,
              totalPages: 1,
            },
          },
        };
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

  // -------------------------------------------------------------------------
  // Récupérer mon entreprise (Manager) - Route: GET /companies/my-company
  // -------------------------------------------------------------------------
  const fetchMyCompany = useCallback(async (): Promise<
    MutationResult<CompanyResponse>
  > => {
    if (!isManager) {
      return { error: 'Accès réservé aux gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await companyService.getMyCompany();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setMyCompany(response.data);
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

  // -------------------------------------------------------------------------
  // Récupérer une entreprise par ID (ADMIN/MANAGER only)
  // -------------------------------------------------------------------------
  const getCompanyById = useCallback(
    async (id: string): Promise<MutationResult<CompanyResponse>> => {
      if (!canManageCompany) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await companyService.getCompanyById(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la récupération');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.setSelectedCompany(response.data);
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
    [canManageCompany, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour une entreprise (ADMIN/MANAGER - Manager = sa société)
  // -------------------------------------------------------------------------
  const updateCompany = useCallback(
    async (
      id: string,
      data: UpdateCompanyData
    ): Promise<MutationResult<CompanyResponse>> => {
      if (!canManageCompany) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateCompanySchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de mise à jour invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await companyService.updateCompany(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateCompany(id, response.data);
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
    [canManageCompany, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Mettre à jour le statut de vérification (Admin only)
  // Route: PATCH /companies/:id/status
  // -------------------------------------------------------------------------
  const updateCompanyStatus = useCallback(
    async (
      id: string,
      data: UpdateCompanyStatusData
    ): Promise<MutationResult<CompanyResponse>> => {
      if (!isAdmin) {
        return { error: 'Accès réservé aux administrateurs' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateCompanyStatusSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de statut invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        const response = await companyService.updateCompanyStatus(
          id,
          validationResult.data
        );

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la mise à jour');
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateCompany(id, response.data);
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
    [isAdmin, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Supprimer une entreprise (ADMIN/MANAGER - Manager = sa société)
  // -------------------------------------------------------------------------
  const deleteCompany = useCallback(
    async (id: string): Promise<MutationResult<{ message: string }>> => {
      if (!canManageCompany) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await companyService.deleteCompany(id);

        if (!response.success) {
          setError(response.error?.message || 'Erreur lors de la suppression');
          return { error: response.error?.message };
        }

        store.removeCompany(id);

        return { data: { message: 'Entreprise supprimée avec succès' } };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inconnue';
        setError(message);
        return { error: message };
      } finally {
        setIsLoading(false);
      }
    },
    [canManageCompany, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Statistiques de mon entreprise (Manager) - Route: GET /companies/my-stats
  // -------------------------------------------------------------------------
  const getMyStats = useCallback(async (): Promise<
    MutationResult<CompanyStats>
  > => {
    if (!isManager) {
      return { error: 'Accès réservé aux gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      const response = await companyService.getMyStats();

      if (!response.success) {
        setError(response.error?.message || 'Erreur lors de la récupération');
        return { error: response.error?.message };
      }

      if (response.data) {
        store.setStats(response.data);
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

  // -------------------------------------------------------------------------
  // Statistiques d'une entreprise (ADMIN/MANAGER)
  // Route: GET /companies/:id/stats
  // -------------------------------------------------------------------------
  const getCompanyStats = useCallback(
    async (id: string): Promise<MutationResult<CompanyStats>> => {
      if (!canManageCompany) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await companyService.getCompanyStats(id);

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
    [canManageCompany, clearError]
  );

  // -------------------------------------------------------------------------
  // Upload Logo - Route: POST /companies/:id/logo
  // -------------------------------------------------------------------------
  const uploadLogo = useCallback(
    async (
      id: string,
      file: File
    ): Promise<MutationResult<UploadLogoResponse>> => {
      if (!canManageCompany) {
        return { error: 'Accès réservé aux administrateurs et gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const response = await companyService.uploadLogo(id, file);

        if (!response.success) {
          setError(response.error?.message || "Erreur lors de l'upload");
          return { error: response.error?.message };
        }

        if (response.data) {
          store.updateCompanyLogo(id, response.data.logoUrl);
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
    [canManageCompany, store, clearError]
  );

  // -------------------------------------------------------------------------
  // Stock Alert Config - Réservé aux gestionnaires
  // -------------------------------------------------------------------------
  const getStockAlertConfig = useCallback(async (): Promise<
    MutationResult<StockAlertConfig>
  > => {
    if (!isManager) {
      return { error: 'Accès réservé aux gestionnaires' };
    }

    setIsLoading(true);
    clearError();

    try {
      // Method not implemented yet - return mock data
      const response = {
        success: true,
        data: {
          id: 'mock-id',
          managerProfileId: 'mock-manager-id',
          defaultThreshold: 5,
          enableAlerts: true,
          alertFrequency: AlertFrequency.DAILY,
          notifyEmails: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      if (!response.success) {
        setError('Erreur lors de la récupération');
        return { error: 'Erreur lors de la récupération' };
      }

      if (response.data) {
        store.setStockAlertConfig(response.data);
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

  const updateStockAlertConfig = useCallback(
    async (
      data: UpdateStockAlertConfigData
    ): Promise<MutationResult<StockAlertConfig>> => {
      if (!isManager) {
        return { error: 'Accès réservé aux gestionnaires' };
      }

      setIsLoading(true);
      clearError();

      try {
        const validationResult = updateStockAlertConfigSchema.safeParse(data);

        if (!validationResult.success) {
          return {
            error: 'Données de configuration invalides',
            validationErrors: formatZodErrors(validationResult.error),
          };
        }

        // Method not implemented yet - return mock success
        const response = {
          success: true,
          data: {
            id: 'mock-id',
            managerProfileId: 'mock-manager-id',
            defaultThreshold: validationResult.data.defaultThreshold ?? 5,
            enableAlerts: validationResult.data.enableAlerts ?? true,
            alertFrequency:
              validationResult.data.alertFrequency ?? AlertFrequency.DAILY,
            notifyEmails: validationResult.data.notifyEmails ?? [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        };

        if (!response.success) {
          setError('Erreur lors de la mise à jour');
          return { error: 'Erreur lors de la mise à jour' };
        }

        if (response.data) {
          store.setStockAlertConfig(response.data);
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

  return {
    // État du store
    companies: store.companies,
    total: store.total,
    page: store.page,
    limit: store.limit,
    totalPages: store.totalPages,
    myCompany: store.myCompany,
    selectedCompany: store.selectedCompany,
    stats: store.stats,
    stockAlertConfig: store.stockAlertConfig,

    // État local
    isLoading,
    error,
    isAdmin,
    isManager,
    canManageCompany,

    // Actions CRUD
    createCompany,
    fetchAllCompanies,
    fetchMyCompany,
    getCompanyById,
    updateCompany,
    deleteCompany,

    // Status Management
    updateCompanyStatus,

    // Statistics
    getMyStats,
    getCompanyStats,

    // Media Management
    uploadLogo,

    // Stock Alert Config
    getStockAlertConfig,
    updateStockAlertConfig,

    // Store Actions
    setSelectedCompany: store.setSelectedCompany,
    clearError,
  };
}
