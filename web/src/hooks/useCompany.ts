// ============================================================================
// HOOKS - COMPANY
// ============================================================================
// hooks/useCompany.ts
import { useCallback, useEffect } from "react";
import { useCompanyStore } from "@/src/stores/company.store";
import type { CompanyQueryParams } from "@/src/types/company";
import { useAuth } from "./useAuth";
import { useCompaniesWs } from "./useWs";

export const useCompany = () => {
  const { user } = useAuth();
  const {
    companies,
    myCompany,
    selectedCompany,
    total,
    page,
    limit,
    isLoading,
    error,
    stats,
    fetchMyCompany,
    fetchMyCompanyStats,
    createMyCompany,
    updateMyCompany,
    deactivateMyCompany,
    uploadMyLogo,
    fetchCompanyBySlug,
    fetchAllCompanies,
    fetchCompanyById,
    fetchCompanyStats,
    updateCompany,
    updateCompanyStatus,
    activateCompany,
    deactivateCompany,
    deleteCompany,
    uploadCompanyLogo,
    setSelectedCompany,
    clearError,
    reset,
  } = useCompanyStore();

  const { isConnected } = useCompaniesWs();

  useEffect(() => {
    if (isConnected) {
      if (user?.role === "MANAGER") {
        fetchMyCompany();
      }
      if (user?.role === "ADMIN") {
        fetchAllCompanies();
      }
    }
  }, [user, isConnected, fetchMyCompany, fetchAllCompanies]);

  // WS : WsProvider → company.store

  const handleFetchAllCompanies = useCallback(
    async (params?: CompanyQueryParams) => {
      await fetchAllCompanies(params);
    },
    [fetchAllCompanies],
  );

  const handleCreateMyCompany = useCallback(
    async (data: Parameters<typeof createMyCompany>[0]) => {
      return await createMyCompany(data);
    },
    [createMyCompany],
  );

  const handleUpdateMyCompany = useCallback(
    async (data: Parameters<typeof updateMyCompany>[0]) => {
      return await updateMyCompany(data);
    },
    [updateMyCompany],
  );

  const handleUpdateCompany = useCallback(
    async (id: string, data: Parameters<typeof updateCompany>[1]) => {
      return await updateCompany(id, data);
    },
    [updateCompany],
  );

  const handleUpdateCompanyStatus = useCallback(
    async (id: string, data: Parameters<typeof updateCompanyStatus>[1]) => {
      return await updateCompanyStatus(id, data);
    },
    [updateCompanyStatus],
  );

  const handleDeleteCompany = useCallback(
    async (id: string) => {
      return await deleteCompany(id);
    },
    [deleteCompany],
  );

  return {
    // State
    companies,
    myCompany,
    selectedCompany,
    total,
    page,
    limit,
    isLoading,
    error,
    stats,
    // Manager actions
    fetchMyCompany,
    fetchMyCompanyStats,
    createMyCompany: handleCreateMyCompany,
    updateMyCompany: handleUpdateMyCompany,
    deactivateMyCompany,
    uploadMyLogo,
    // Public actions
    fetchCompanyBySlug,
    // Admin actions
    fetchAllCompanies: handleFetchAllCompanies,
    fetchCompanyById,
    fetchCompanyStats,
    updateCompany: handleUpdateCompany,
    updateCompanyStatus: handleUpdateCompanyStatus,
    activateCompany,
    deactivateCompany,
    deleteCompany: handleDeleteCompany,
    uploadCompanyLogo,
    // Utils
    setSelectedCompany,
    clearError,
    reset,
  };
};
