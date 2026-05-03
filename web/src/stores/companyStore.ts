/**
 * Store Zustand pour la gestion des entreprises
 */
import {
  CompanyResponse,
  CompanyListResponse,
  CompanyStats,
  StockAlertConfig,
} from '@/src/types/company.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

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
  setMyCompany: (_company: CompanyResponse | null) => void;
  setCompanies: (_data: CompanyListResponse) => void;
  setSelectedCompany: (_company: CompanyResponse | null) => void;
  setStats: (_stats: CompanyStats | null) => void;
  addCompany: (_company: CompanyResponse) => void;
  updateCompany: (_id: string, _updates: Partial<CompanyResponse>) => void;
  removeCompany: (_id: string) => void;
  updateMyCompany: (_updates: Partial<CompanyResponse>) => void;
  updateCompanyLogo: (_id: string, _logoUrl: string) => void;
  setStockAlertConfig: (_config: StockAlertConfig | null) => void;
  setLoading: (_loading: boolean) => void;
  setError: (_error: string | null) => void;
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
    set => ({
      ...initialState,

      setMyCompany: _company =>
        set({
          myCompany: _company,
        }),

      setCompanies: _data =>
        set({
          companies: _data?.data ?? [],
          total: _data?.meta?.total ?? 0,
          page: _data?.meta?.page ?? 1,
          limit: _data?.meta?.limit ?? 10,
          totalPages: _data?.meta?.totalPages ?? 1,
        }),

      setSelectedCompany: _company =>
        set({
          selectedCompany: _company,
        }),

      setStats: _stats =>
        set({
          stats: _stats,
        }),

      addCompany: _company =>
        set(state => ({
          companies: [_company, ...state.companies],
          total: state.total + 1,
        })),

      updateCompany: (_id, _updates) =>
        set(state => ({
          companies: state.companies.map(c =>
            c.id === _id ? { ...c, ..._updates } : c
          ),
          selectedCompany:
            state.selectedCompany?.id === _id
              ? { ...state.selectedCompany, ..._updates }
              : state.selectedCompany,
          myCompany:
            state.myCompany?.id === _id
              ? { ...state.myCompany, ..._updates }
              : state.myCompany,
        })),

      removeCompany: _id =>
        set(state => ({
          companies: state.companies.filter(c => c.id !== _id),
          total: state.total - 1,
          selectedCompany:
            state.selectedCompany?.id === _id ? null : state.selectedCompany,
          myCompany: state.myCompany?.id === _id ? null : state.myCompany,
        })),

      updateMyCompany: _updates =>
        set(state => ({
          myCompany: state.myCompany
            ? { ...state.myCompany, ..._updates }
            : null,
        })),

      updateCompanyLogo: (_id, _logoUrl) =>
        set(state => ({
          companies: state.companies.map(c =>
            c.id === _id ? { ...c, logoUrl: _logoUrl } : c
          ),
          selectedCompany:
            state.selectedCompany?.id === _id
              ? { ...state.selectedCompany, logoUrl: _logoUrl }
              : state.selectedCompany,
          myCompany:
            state.myCompany?.id === _id
              ? { ...state.myCompany, logoUrl: _logoUrl }
              : state.myCompany,
        })),

      setStockAlertConfig: _config =>
        set({
          stockAlertConfig: _config,
        }),

      setLoading: _loading => set({ isLoading: _loading }),

      setError: _error => set({ error: _error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: 'company-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: state => ({
        // Ne persister que les données essentielles
        myCompany: state.myCompany,
        companies: state.companies,
        total: state.total,
      }),
    }
  )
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
