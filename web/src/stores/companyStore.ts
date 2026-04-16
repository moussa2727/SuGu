/**
 * Store Zustand pour la gestion des entreprises
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  CompanyResponse,
  CompanyListResponse,
  CompanyStats,
  StockAlertConfig,
} from "@/src/types/company.types";

interface CompanyState {
  // Entreprise actuelle (my-company)
  myCompany: CompanyResponse | null;

  // Liste des entreprises (admin)
  companies: CompanyResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Entreprise sélectionnée (détail)
  selectedCompany: CompanyResponse | null;

  // Statistiques
  stats: CompanyStats | null;

  // Stock Alert Config
  stockAlertConfig: StockAlertConfig | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setMyCompany: (company: CompanyResponse | null) => void;
  setCompanies: (data: CompanyListResponse) => void;
  setSelectedCompany: (company: CompanyResponse | null) => void;
  setStats: (stats: CompanyStats | null) => void;
  addCompany: (company: CompanyResponse) => void;
  updateCompany: (id: string, updates: Partial<CompanyResponse>) => void;
  removeCompany: (id: string) => void;
  updateMyCompany: (updates: Partial<CompanyResponse>) => void;
  updateCompanyLogo: (id: string, logoUrl: string) => void;
  setStockAlertConfig: (config: StockAlertConfig | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  myCompany: null,
  companies: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  selectedCompany: null,
  stats: null,
  stockAlertConfig: null,
  isLoading: false,
  error: null,
};

export const useCompanyStore = create<CompanyState>()(
  persist(
    (set) => ({
      ...initialState,

      setMyCompany: (company) =>
        set({
          myCompany: company,
        }),

      setCompanies: (data) =>
        set({
          companies: data.data,
          total: data.meta.total,
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
        }),

      setSelectedCompany: (company) =>
        set({
          selectedCompany: company,
        }),

      setStats: (stats) =>
        set({
          stats,
        }),

      addCompany: (company) =>
        set((state) => ({
          companies: [company, ...state.companies],
          total: state.total + 1,
        })),

      updateCompany: (id, updates) =>
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === id ? { ...c, ...updates } : c,
          ),
          selectedCompany:
            state.selectedCompany?.id === id
              ? { ...state.selectedCompany, ...updates }
              : state.selectedCompany,
          myCompany:
            state.myCompany?.id === id
              ? { ...state.myCompany, ...updates }
              : state.myCompany,
        })),

      removeCompany: (id) =>
        set((state) => ({
          companies: state.companies.filter((c) => c.id !== id),
          total: state.total - 1,
          selectedCompany:
            state.selectedCompany?.id === id ? null : state.selectedCompany,
          myCompany: state.myCompany?.id === id ? null : state.myCompany,
        })),

      updateMyCompany: (updates) =>
        set((state) => ({
          myCompany: state.myCompany
            ? { ...state.myCompany, ...updates }
            : null,
        })),

      updateCompanyLogo: (id, logoUrl) =>
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === id ? { ...c, logoUrl } : c,
          ),
          selectedCompany:
            state.selectedCompany?.id === id
              ? { ...state.selectedCompany, logoUrl }
              : state.selectedCompany,
          myCompany:
            state.myCompany?.id === id
              ? { ...state.myCompany, logoUrl }
              : state.myCompany,
        })),

      setStockAlertConfig: (config) =>
        set({
          stockAlertConfig: config,
        }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: "company-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Ne persister que les données essentielles
        myCompany: state.myCompany,
        companies: state.companies,
        total: state.total,
      }),
    },
  ),
);

// Hook helper pour accéder au store
export function useCompanyStoreHook() {
  const store = useCompanyStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasCompany: !!store.myCompany,
    isVerified: store.myCompany?.isVerified ?? false,
    companyId: store.myCompany?.id,
  };
}
