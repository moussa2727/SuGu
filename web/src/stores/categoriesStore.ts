import { Category, CategoryTree } from '@/src/types/categories.types';
import { create } from 'zustand';

interface CategoriesStore {
  // État
  categories: Category[];
  categoryTree: CategoryTree[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setCategories: (_categories: Category[]) => void;
  setCategoryTree: (_categoryTree: CategoryTree[]) => void;
  setLoading: (_loading: boolean) => void;
  setError: (_error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

export const useCategoriesStore = create<CategoriesStore>(set => ({
  // État initial
  categories: [],
  categoryTree: [],
  isLoading: false,
  error: null,

  // Actions
  setCategories: _categories => set({ categories: _categories }),

  setCategoryTree: _categoryTree => set({ categoryTree: _categoryTree }),

  setLoading: _isLoading => set({ isLoading: _isLoading }),

  setError: _error => set({ error: _error }),

  clearError: () => set({ error: null }),

  reset: () =>
    set({
      categories: [],
      categoryTree: [],
      isLoading: false,
      error: null,
    }),
}));
