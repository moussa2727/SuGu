/**
 * Store Zustand pour la gestion du panier (Cart)
 * Simplifié pour correspondre strictement au backend
 */
import { Cart, CartItem } from '@/src/types/cart.types';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface CartState {
  // Données principales
  cart: Cart | null;
  isLoading: boolean;
  error: string | null;

  // Getters dérivés
  itemCount: number;
  totalAmount: number;
  hasItems: boolean;

  // Actions principales
  setCart: (_cart: Cart) => void;
  addItem: (_item: CartItem) => void;
  updateItem: (_itemId: string, _quantity: number) => void;
  removeItem: (_itemId: string) => void;
  clearCart: () => void;
  setLoading: (_loading: boolean) => void;
  setError: (_error: string | null) => void;
  reset: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      // État initial
      cart: null,
      isLoading: false,
      error: null,

      // Getters dérivés
      get itemCount() {
        return get().cart?.items.length ?? 0;
      },
      get totalAmount() {
        return get().cart?.totalAmount ?? 0;
      },
      get hasItems() {
        return (get().cart?.items.length ?? 0) > 0;
      },

      // Actions principales
      setCart: _cart => set({ cart: _cart }),

      addItem: _item => {
        const currentCart = get().cart;
        if (!currentCart) return;

        const existingItemIndex = currentCart.items.findIndex(
          existingItem => existingItem.id === _item.id
        );

        let updatedItems: CartItem[];
        if (existingItemIndex >= 0) {
          // Mettre à jour l'item existant
          updatedItems = currentCart.items.map((existingItem, index) =>
            index === existingItemIndex
              ? {
                  ...existingItem,
                  quantity: existingItem.quantity + _item.quantity,
                }
              : existingItem
          );
        } else {
          // Ajouter le nouvel item
          updatedItems = [...currentCart.items, _item];
        }

        set({
          cart: {
            ...currentCart,
            items: updatedItems,
            totalItems: updatedItems.length,
            totalAmount: updatedItems.reduce(
              (sum, item) => sum + item.subtotal,
              0
            ),
          },
        });
      },

      updateItem: (_itemId, _quantity) => {
        const currentCart = get().cart;
        if (!currentCart) return;

        const updatedItems = currentCart.items.map(item =>
          item.id === _itemId
            ? {
                ...item,
                quantity: _quantity,
                subtotal: _quantity * item.unitPrice,
              }
            : item
        );

        set({
          cart: {
            ...currentCart,
            items: updatedItems,
            totalItems: updatedItems.length,
            totalAmount: updatedItems.reduce(
              (sum, item) => sum + item.subtotal,
              0
            ),
          },
        });
      },

      removeItem: _itemId => {
        const currentCart = get().cart;
        if (!currentCart) return;

        const updatedItems = currentCart.items.filter(
          item => item.id !== _itemId
        );

        set({
          cart: {
            ...currentCart,
            items: updatedItems,
            totalItems: updatedItems.length,
            totalAmount: updatedItems.reduce(
              (sum, item) => sum + item.subtotal,
              0
            ),
          },
        });
      },

      clearCart: () => set({ cart: null }),

      setLoading: _loading => set({ isLoading: _loading }),

      setError: _error => set({ error: _error }),

      reset: () => set({ cart: null, isLoading: false, error: null }),
    }),
    {
      name: 'cart-storage',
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
        cart: state.cart,
      }),
    }
  )
);
