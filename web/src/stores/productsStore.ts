/**
 * Store Zustand pour la gestion des produits
 */
import {
  ProductResponse,
  ProductListResponse,
  ProductDetailResponse,
  ManagerProductsSummary,
  StockAlert,
} from '@/src/types/products.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface ProductsState {
  // Liste des produits
  products: ProductResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Produit détaillé
  selectedProduct: ProductDetailResponse | null;

  // Produits du manager connecté
  myProducts: ProductResponse[];
  myProductsTotal: number;

  // Résumé pour manager
  managerSummary: ManagerProductsSummary | null;

  // Alertes stock
  stockAlerts: StockAlert[];
  stockAlertsTotal: number;

  // État
  isLoading: boolean;
  error: string | null;

  // Actions
  setProducts: (data: ProductListResponse) => void;
  setMyProducts: (data: ProductResponse[] | ProductListResponse) => void;
  setSelectedProduct: (product: ProductDetailResponse | null) => void;
  setManagerSummary: (summary: ManagerProductsSummary | null) => void;
  setStockAlerts: (data: {
    data: StockAlert[];
    meta: { total: number };
  }) => void;
  addProduct: (product: ProductResponse) => void;
  updateProduct: (id: string, updates: Partial<ProductResponse>) => void;
  removeProduct: (id: string) => void;
  updateProductStock: (id: string, quantity: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  products: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  selectedProduct: null,
  myProducts: [],
  myProductsTotal: 0,
  managerSummary: null,
  stockAlerts: [],
  stockAlertsTotal: 0,
  isLoading: false,
  error: null,
};

export const useProductsStore = create<ProductsState>()(
  persist(
    set => ({
      ...initialState,

      setProducts: data =>
        set({
          products: data.data,
          total: data.meta.total,
          page: data.meta.page,
          limit: data.meta.limit,
          totalPages: data.meta.totalPages,
        }),

      setMyProducts: data =>
        set({
          myProducts: Array.isArray(data) ? data : data.data,
          myProductsTotal: Array.isArray(data) ? data.length : data.meta.total,
        }),

      setSelectedProduct: product =>
        set({
          selectedProduct: product,
        }),

      setManagerSummary: summary =>
        set({
          managerSummary: summary,
        }),

      setStockAlerts: data =>
        set({
          stockAlerts: data.data,
          stockAlertsTotal: data.meta.total,
        }),

      addProduct: product =>
        set(state => ({
          products: [product, ...state.products],
          myProducts: [product, ...state.myProducts],
          total: state.total + 1,
          myProductsTotal: state.myProductsTotal + 1,
        })),

      updateProduct: (id, updates) =>
        set(state => ({
          products: state.products.map(p =>
            p.id === id ? { ...p, ...updates } : p
          ),
          myProducts: state.myProducts.map(p =>
            p.id === id ? { ...p, ...updates } : p
          ),
          selectedProduct:
            state.selectedProduct?.id === id
              ? { ...state.selectedProduct, ...updates }
              : state.selectedProduct,
        })),

      removeProduct: id =>
        set(state => ({
          products: state.products.filter(p => p.id !== id),
          myProducts: state.myProducts.filter(p => p.id !== id),
          total: state.total - 1,
          myProductsTotal: state.myProductsTotal - 1,
          selectedProduct:
            state.selectedProduct?.id === id ? null : state.selectedProduct,
        })),

      updateProductStock: (id, quantity) =>
        set(state => {
          const updates = {
            stockQuantity: quantity,
            isOutOfStock: quantity === 0,
            hasLowStock:
              quantity <=
              (state.products.find(p => p.id === id)?.lowStockThreshold || 5),
          };

          return {
            products: state.products.map(p =>
              p.id === id ? { ...p, ...updates } : p
            ),
            myProducts: state.myProducts.map(p =>
              p.id === id ? { ...p, ...updates } : p
            ),
            selectedProduct:
              state.selectedProduct?.id === id
                ? { ...state.selectedProduct, ...updates }
                : state.selectedProduct,
          };
        }),

      setLoading: isLoading => set({ isLoading }),

      setError: error => set({ error }),

      clearError: () => set({ error: null }),

      reset: () => set(initialState),
    }),
    {
      name: 'products-storage',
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
        products: state.products,
        myProducts: state.myProducts,
        selectedProduct: state.selectedProduct,
        managerSummary: state.managerSummary,
      }),
    }
  )
);

// Hook helper pour accéder au store
export function useProductsStoreHook() {
  const store = useProductsStore();

  return {
    // État
    ...store,

    // Getters dérivés
    hasProducts: store.products.length > 0,
    hasLowStockProducts: store.products.some(p => p.hasLowStock),
    outOfStockCount: store.products.filter(p => p.isOutOfStock).length,
    activeProductsCount: store.products.filter(p => p.isActive).length,
  };
}
