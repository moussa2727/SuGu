import {
  StockMovementResponse,
  StockMovementListResponse,
  StockAlertResponse,
  StockAlertListResponse,
  StockStats,
  StockAvailability,
  BatchStockCheck,
} from '@/src/types/stock.types';
import { create } from 'zustand';

interface StockStore {
  // Mouvements de stock
  movements: StockMovementResponse[];
  movementsMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null;

  // Alertes de stock
  alerts: StockAlertResponse[];
  alertsMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  } | null;

  // Statistiques
  stats: StockStats | null;

  // Disponibilité
  availability: StockAvailability | null;
  batchCheck: BatchStockCheck | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setMovements: (data: StockMovementListResponse) => void;
  setAlerts: (data: StockAlertListResponse) => void;
  setStats: (stats: StockStats) => void;
  setAvailability: (availability: StockAvailability) => void;
  setBatchCheck: (batchCheck: BatchStockCheck) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

export const useStockStore = create<StockStore>(set => ({
  // État initial
  movements: [],
  movementsMeta: null,
  alerts: [],
  alertsMeta: null,
  stats: null,
  availability: null,
  batchCheck: null,
  isLoading: false,
  error: null,

  // Actions
  setMovements: data =>
    set({
      movements: data?.data ?? [],
      movementsMeta: data?.meta ?? null,
    }),

  setAlerts: data =>
    set({
      alerts: data?.data ?? [],
      alertsMeta: data?.meta ?? null,
    }),

  setStats: stats => set({ stats }),

  setAvailability: availability => set({ availability }),

  setBatchCheck: batchCheck => set({ batchCheck }),

  setLoading: loading => set({ isLoading: loading }),

  setError: error => set({ error }),

  clearError: () => set({ error: null }),

  reset: () =>
    set({
      movements: [],
      movementsMeta: null,
      alerts: [],
      alertsMeta: null,
      stats: null,
      availability: null,
      batchCheck: null,
      isLoading: false,
      error: null,
    }),
}));
