// ============================================================================
// STORE - COMPANY
// ============================================================================
// stores/company.store.ts
import { companyService } from "@/src/services/company.service";
import type {
  Company,
  CompanyStats,
  CompanyQueryParams,
} from "@/src/types/company";
import { create } from "zustand";

interface CompanyStoreState {
  // State
  companies: Company[];
  myCompany: Company | null;
  selectedCompany: Company | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;
  stats: CompanyStats | null;

  // Manager actions
  fetchMyCompany: () => Promise<Company | null>;
  fetchMyCompanyStats: () => Promise<CompanyStats | null>;
  createMyCompany: (
    data: Parameters<typeof companyService.createMyCompany>[0],
  ) => Promise<Company | null>;
  updateMyCompany: (
    data: Parameters<typeof companyService.updateMyCompany>[0],
  ) => Promise<Company | null>;
  deactivateMyCompany: (
    reason?: string,
  ) => Promise<{ message: string; productsDeactivated: number } | null>;
  uploadMyLogo: (
    file: File,
  ) => Promise<{ logoUrl: string; publicId: string } | null>;

  // Public actions
  fetchCompanyBySlug: (slug: string) => Promise<Company | null>;

  // Admin actions
  fetchAllCompanies: (params?: CompanyQueryParams) => Promise<void>;
  fetchCompanyById: (id: string) => Promise<Company | null>;
  fetchCompanyStats: (id: string) => Promise<CompanyStats | null>;
  updateCompany: (
    id: string,
    data: Parameters<typeof companyService.updateCompany>[1],
  ) => Promise<Company | null>;
  updateCompanyStatus: (
    id: string,
    data: Parameters<typeof companyService.updateCompanyStatus>[1],
  ) => Promise<Company | null>;
  activateCompany: (
    id: string,
  ) => Promise<{ message: string; productsReactivated: number } | null>;
  deactivateCompany: (
    id: string,
    reason?: string,
  ) => Promise<{ message: string; productsDeactivated: number } | null>;
  deleteCompany: (id: string) => Promise<boolean>;
  uploadCompanyLogo: (
    id: string,
    file: File,
  ) => Promise<{ logoUrl: string; publicId: string } | null>;

  // Utils
  setSelectedCompany: (company: Company | null) => void;
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleCompanyEvent: (companyId: string) => void;
}

const initialState = {
  companies: [],
  myCompany: null,
  selectedCompany: null,
  total: 0,
  page: 1,
  limit: 10,
  isLoading: false,
  error: null,
  stats: null,
};

export const useCompanyStore = create<CompanyStoreState>((set, get) => ({
  ...initialState,

  // ==================== MANAGER ACTIONS ====================

  fetchMyCompany: async () => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.getMyCompany();
      set({ myCompany: company, isLoading: false });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  fetchMyCompanyStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const stats = await companyService.getMyCompanyStats();
      set({ stats, isLoading: false });
      return stats;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  createMyCompany: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.createMyCompany(data);
      set({ myCompany: company, isLoading: false });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateMyCompany: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.updateMyCompany(data);
      set({ myCompany: company, isLoading: false });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deactivateMyCompany: async (reason) => {
    set({ isLoading: true, error: null });
    try {
      const result = await companyService.deactivateMyCompany(reason);
      if (get().myCompany) {
        set({
          myCompany: {
            ...get().myCompany!,
            companyIsActive: false,
            isActive: false,
          },
        });
      }
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  uploadMyLogo: async (file) => {
    set({ isLoading: true, error: null });
    try {
      const result = await companyService.uploadMyLogo(file);
      if (get().myCompany) {
        set({ myCompany: { ...get().myCompany!, logoUrl: result.logoUrl } });
      }
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== PUBLIC ACTIONS ====================

  fetchCompanyBySlug: async (slug) => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.findCompanyBySlug(slug);
      set({ selectedCompany: company, isLoading: false });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== ADMIN ACTIONS ====================
  fetchAllCompanies: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 10 } = params;
      const response = await companyService.getAllCompanies({
        ...params,
        page,
        limit,
      });

      // La réponse a toujours la structure { data, meta }
      set({
        companies: response.data || [],
        total: response.meta?.total || 0,
        page: response.meta?.page || page,
        limit: response.meta?.limit || limit,
        isLoading: false,
        error: null,
      });
    } catch (error: any) {
      if (error?.response?.status !== 401) {
        set({
          isLoading: false,
          error:
            error instanceof Error
              ? error.message
              : "Erreur lors du chargement des entreprises",
        });
      } else {
        set({ isLoading: false });
      }
    }
  },
  fetchCompanyById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.getCompanyById(id);
      set({ selectedCompany: company, isLoading: false });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  fetchCompanyStats: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const stats = await companyService.getCompanyStats(id);
      set({ stats, isLoading: false });
      return stats;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateCompany: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.updateCompany(id, data);
      const { companies, selectedCompany } = get();
      set({
        companies: companies.map((c) => (c.id === id ? company : c)),
        selectedCompany: selectedCompany?.id === id ? company : selectedCompany,
        isLoading: false,
      });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateCompanyStatus: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const company = await companyService.updateCompanyStatus(id, data);
      const { companies, selectedCompany } = get();
      set({
        companies: companies.map((c) => (c.id === id ? company : c)),
        selectedCompany: selectedCompany?.id === id ? company : selectedCompany,
        isLoading: false,
      });
      return company;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  activateCompany: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const result = await companyService.activateCompany(id);
      // Refresh company data after activation
      await get().fetchCompanyById(id);
      await get().fetchAllCompanies({ page: get().page, limit: get().limit });
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deactivateCompany: async (id, reason) => {
    set({ isLoading: true, error: null });
    try {
      const result = await companyService.deactivateCompany(id, reason);
      await get().fetchCompanyById(id);
      await get().fetchAllCompanies({ page: get().page, limit: get().limit });
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deleteCompany: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await companyService.deleteCompany(id);
      const { companies, total, selectedCompany } = get();
      set({
        companies: companies.filter((c) => c.id !== id),
        total: total - 1,
        selectedCompany: selectedCompany?.id === id ? null : selectedCompany,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return false;
    }
  },

  uploadCompanyLogo: async (id, file) => {
    set({ isLoading: true, error: null });
    try {
      const result = await companyService.uploadCompanyLogo(id, file);
      await get().fetchCompanyById(id);
      set({ isLoading: false });
      return result;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== UTILS ====================

  setSelectedCompany: (company) => {
    set({ selectedCompany: company });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  handleCompanyEvent: (companyId) => {
    const {
      selectedCompany,
      myCompany,
      fetchCompanyById,
      fetchAllCompanies,
      fetchMyCompany,
    } = get();
    if (selectedCompany?.id === companyId) {
      void fetchCompanyById(companyId);
    }
    if (myCompany?.id === companyId) {
      void fetchMyCompany();
    }
    void fetchAllCompanies();
  },
}));
