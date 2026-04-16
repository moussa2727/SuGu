/**
 * Store Zustand pour la gestion des paiements
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  PaymentResponse,
  PaymentListResponse,
  PaymentStatus,
} from "@/src/types/payments.types";

interface PaymentsState {
  // Liste des paiements
  payments: PaymentResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Paiements d'une commande
  orderPayments: PaymentResponse[];

  // Paiement sélectionné (détail)
  selectedPayment: PaymentResponse | null;

  // 🆕 Derniers filtres utilisés
  lastFilters?: {
    orderId?: string;
    status?: PaymentStatus;
    page?: number;
  };

  // 🆕 Dernière page consultée (pour restauration)
  lastPage?: number;

  // Statistiques
  statistics: {
    total: number;
    today: number;
    thisMonth: number;
    byStatus: Record<string, number>;
    byMethod: Record<string, number>;
  } | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setPayments: (data: PaymentListResponse) => void;
  setOrderPayments: (payments: PaymentResponse[]) => void;
  setSelectedPayment: (payment: PaymentResponse | null) => void;
  setStatistics: (stats: PaymentsState["statistics"]) => void;
  setLastFilters: (filters: PaymentsState["lastFilters"]) => void;
  setLastPage: (page: number) => void;
  addPayment: (payment: PaymentResponse) => void;
  updatePayment: (id: string, updates: Partial<PaymentResponse>) => void;
  updatePaymentStatus: (id: string, status: PaymentStatus) => void;
  removePayment: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  payments: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  orderPayments: [],
  selectedPayment: null,
  lastFilters: undefined,
  lastPage: undefined,
  statistics: null,
  isLoading: false,
  error: null,
};

export const usePaymentsStore = create<PaymentsState>()(
  persist(
    (set) => ({
      ...initialState,

      setPayments: (data) =>
        set({
          payments: data.data,
          total: data.meta.total,
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
        }),

      setOrderPayments: (payments) =>
        set({
          orderPayments: payments,
        }),

      setSelectedPayment: (payment) =>
        set({
          selectedPayment: payment,
        }),

      setStatistics: (stats) =>
        set({
          statistics: stats,
        }),

      setLastFilters: (filters) =>
        set({
          lastFilters: filters,
        }),

      setLastPage: (page) =>
        set({
          lastPage: page,
        }),

      addPayment: (payment) =>
        set((state) => ({
          payments: [payment, ...state.payments],
          total: state.total + 1,
        })),

      updatePayment: (id, updates) =>
        set((state) => ({
          payments: state.payments.map((p) =>
            p.id === id ? { ...p, ...updates } : p,
          ),
          orderPayments: state.orderPayments.map((p) =>
            p.id === id ? { ...p, ...updates } : p,
          ),
          selectedPayment:
            state.selectedPayment?.id === id
              ? { ...state.selectedPayment, ...updates }
              : state.selectedPayment,
        })),

      updatePaymentStatus: (id, status) =>
        set((state) => {
          const updates = { status };
          return {
            payments: state.payments.map((p) =>
              p.id === id ? { ...p, ...updates } : p,
            ),
            orderPayments: state.orderPayments.map((p) =>
              p.id === id ? { ...p, ...updates } : p,
            ),
            selectedPayment:
              state.selectedPayment?.id === id
                ? { ...state.selectedPayment, ...updates }
                : state.selectedPayment,
          };
        }),

      removePayment: (id) =>
        set((state) => ({
          payments: state.payments.filter((p) => p.id !== id),
          orderPayments: state.orderPayments.filter((p) => p.id !== id),
          total: state.total - 1,
          selectedPayment:
            state.selectedPayment?.id === id ? null : state.selectedPayment,
        })),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: "payments-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // ✅ Garder le dernier paiement consulté
        selectedPayment: state.selectedPayment,

        // ✅ Optionnel : garder les filtres de recherche
        lastFilters: state.lastFilters,

        // ✅ Optionnel : garder la dernière page consultée (si pas trop de données)
        lastPage: state.page <= 3 ? state.page : undefined, // Seulement les 3 premières pages
      }),
      // ⏱️ Versionner le store pour migrations futures
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        if (version === 0) {
          // Migration depuis ancienne version
          const state = persistedState as { selectedPayment?: unknown };
          return { ...state, lastFilters: undefined, lastPage: undefined };
        }
        return persistedState as PaymentsState;
      },
    },
  ),
);

// Hook helper pour accéder au store
export function usePaymentsStoreHook() {
  const store = usePaymentsStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasPayments: store.payments.length > 0,
    paidPaymentsCount: store.payments.filter((p) => p.status === "PAID").length,
    pendingPaymentsCount: store.payments.filter((p) => p.status === "PENDING")
      .length,
    totalAmount: store.payments.reduce((sum, p) => sum + p.amount, 0),

    // 🆕 Getters pour les nouvelles propriétés
    hasLastFilters: !!store.lastFilters,
    lastPage: store.lastPage,
    canRestoreLastPage: !!store.lastPage && store.lastPage <= 3,
  };
}
