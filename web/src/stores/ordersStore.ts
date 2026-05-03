/**
 * Store Zustand pour la gestion des commandes
 */
import {
  OrderResponse,
  OrderListResponse,
  OrderStatus,
} from '@/src/types/orders.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface OrdersState {
  // Liste des commandes
  orders: OrderResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Commandes du client connecté
  myOrders: OrderResponse[];
  myOrdersTotal: number;

  // Commande sélectionnée (détail)
  selectedOrder: OrderResponse | null;

  // Statistiques
  statistics: {
    total: number;
    today: number;
    thisMonth: number;
    pending: number;
    completed: number;
    cancelled: number;
  } | null;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setOrders: (data: OrderListResponse) => void;
  setMyOrders: (data: OrderListResponse) => void;
  setSelectedOrder: (order: OrderResponse | null) => void;
  setStatistics: (stats: OrdersState['statistics']) => void;
  addOrder: (order: OrderResponse) => void;
  updateOrder: (id: string, updates: Partial<OrderResponse>) => void;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  removeOrder: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  orders: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  myOrders: [],
  myOrdersTotal: 0,
  selectedOrder: null,
  statistics: null,
  isLoading: false,
  error: null,
};

export const useOrdersStore = create<OrdersState>()(
  persist(
    set => ({
      ...initialState,

      setOrders: data =>
        set({
          orders: data.data,
          total: data.meta.total,
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
        }),

      setMyOrders: data =>
        set({
          myOrders: data.data,
          myOrdersTotal: data.meta.total,
        }),

      setSelectedOrder: order =>
        set({
          selectedOrder: order,
        }),

      setStatistics: stats =>
        set({
          statistics: stats,
        }),

      addOrder: order =>
        set(state => ({
          orders: [order, ...state.orders],
          myOrders: [order, ...state.myOrders],
          total: state.total + 1,
          myOrdersTotal: state.myOrdersTotal + 1,
        })),

      updateOrder: (id, updates) =>
        set(state => ({
          orders: state.orders.map(o =>
            o.id === id ? { ...o, ...updates } : o
          ),
          myOrders: state.myOrders.map(o =>
            o.id === id ? { ...o, ...updates } : o
          ),
          selectedOrder:
            state.selectedOrder?.id === id
              ? { ...state.selectedOrder, ...updates }
              : state.selectedOrder,
        })),

      updateOrderStatus: (id, status) =>
        set(state => {
          const updates = { orderStatus: status };
          return {
            orders: state.orders.map(o =>
              o.id === id ? { ...o, ...updates } : o
            ),
            myOrders: state.myOrders.map(o =>
              o.id === id ? { ...o, ...updates } : o
            ),
            selectedOrder:
              state.selectedOrder?.id === id
                ? { ...state.selectedOrder, ...updates }
                : state.selectedOrder,
          };
        }),

      removeOrder: id =>
        set(state => ({
          orders: state.orders.filter(o => o.id !== id),
          myOrders: state.myOrders.filter(o => o.id !== id),
          total: state.total - 1,
          myOrdersTotal: state.myOrdersTotal - 1,
          selectedOrder:
            state.selectedOrder?.id === id ? null : state.selectedOrder,
        })),

      setLoading: isLoading => set({ isLoading }),

      setError: error => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: 'orders-storage',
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
        myOrders: state.myOrders,
        myOrdersTotal: state.myOrdersTotal,
        selectedOrder: state.selectedOrder,
      }),
    }
  )
);

// Hook helper pour accéder au store
export function useOrdersStoreHook() {
  const store = useOrdersStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasOrders: store.orders.length > 0,
    hasMyOrders: store.myOrders.length > 0,
    pendingOrdersCount: store.orders.filter(o => o.orderStatus === 'PENDING')
      .length,
    completedOrdersCount: store.orders.filter(
      o => o.orderStatus === 'DELIVERED'
    ).length,
  };
}
