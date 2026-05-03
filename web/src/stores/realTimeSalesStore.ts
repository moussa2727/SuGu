/**
 * Store Zustand pour la gestion des ventes temps réel
 */
import { RealTimeSaleEvent } from '@/src/validators/websocket/realtime-sales.validator';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface RealTimeSalesState {
  // État de connexion
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;

  // Room actuelle
  currentRoom: string | null;
  roomType: 'company' | 'admin' | null;

  // Événements temps réel
  realTimeEvents: RealTimeSaleEvent[];

  // Statistiques de ventes
  salesStats: {
    totalSales: number;
    totalOrders: number;
    totalItems: number;
    todaySales: number;
    todayOrders: number;
    companyName?: string;
  } | null;

  // Actions
  setConnected: (connected: boolean) => void;
  setConnecting: (connecting: boolean) => void;
  setError: (error: string | null) => void;
  setCurrentRoom: (room: string | null) => void;
  setRoomType: (type: 'company' | 'admin' | null) => void;
  addRealTimeEvent: (event: RealTimeSaleEvent) => void;
  clearRealTimeEvents: () => void;
  setSalesStats: (stats: RealTimeSalesState['salesStats']) => void;
  reset: () => void;
}

const initialState = {
  isConnected: false,
  isConnecting: false,
  error: null,
  currentRoom: null,
  roomType: null,
  realTimeEvents: [],
  salesStats: null,
};

export const useRealTimeSalesStore = create<RealTimeSalesState>()(
  persist(
    set => ({
      ...initialState,

      setConnected: isConnected =>
        set({ isConnected, error: isConnected ? null : initialState.error }),

      setConnecting: isConnecting => set({ isConnecting }),

      setError: error => set({ error }),

      setCurrentRoom: room => set({ currentRoom: room }),

      setRoomType: type => set({ roomType: type }),

      addRealTimeEvent: event =>
        set(state => ({
          realTimeEvents: [event, ...state.realTimeEvents],
        })),

      clearRealTimeEvents: () => set({ realTimeEvents: [] }),

      setSalesStats: stats => set({ salesStats: stats }),

      reset: () => set(initialState),
    }),
    {
      name: 'realtime-sales-storage',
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
        currentRoom: state.currentRoom,
        roomType: state.roomType,
        realTimeEvents: state.realTimeEvents.slice(-50), // Garder seulement les 50 derniers événements
        salesStats: state.salesStats,
      }),
    }
  )
);

// Hook helper pour accéder au store
export function useRealTimeSalesStoreHook() {
  const store = useRealTimeSalesStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasEvents: store.realTimeEvents.length > 0,
    eventsCount: store.realTimeEvents.length,
    isConnectedToCompany: store.roomType === 'company',
    isConnectedToAdmin: store.roomType === 'admin',

    // Getters pour les statistiques
    totalSalesToday: store.salesStats?.todaySales || 0,
    totalOrdersToday: store.salesStats?.todayOrders || 0,
    totalSales: store.salesStats?.totalSales || 0,
    totalOrders: store.salesStats?.totalOrders || 0,
    totalItems: store.salesStats?.totalItems || 0,
  };
}
