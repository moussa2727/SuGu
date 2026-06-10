// ============================================================================
// STORE - CATEGORIES
// ============================================================================
// stores/category.store.ts
import { categoryService } from "@/src/services/category.service";
import type {
  Category,
  CreateCategoryData,
  UpdateCategoryData,
  ReorderCategoryData,
} from "@/src/types/category";
import { create } from "zustand";

interface CategoryStoreState {
  // State
  categories: Category[];
  categoryTree: Category[];
  fullCategoryTree: Category[];
  selectedCategory: Category | null;
  isLoading: boolean;
  error: string | null;

  // Public actions
  fetchCategories: () => Promise<void>;
  fetchCategoryTree: () => Promise<void>;
  fetchCategoryBySlug: (slug: string) => Promise<Category | null>;
  fetchCategorySubtree: (id: string) => Promise<Category | null>;
  fetchCategoryById: (id: string) => Promise<Category | null>;

  // Manager/Admin actions
  fetchAllCategoriesForManager: () => Promise<void>;
  fetchFullCategoryTree: () => Promise<void>;

  // Admin actions
  createCategory: (data: CreateCategoryData) => Promise<Category | null>;
  updateCategory: (
    id: string,
    data: UpdateCategoryData,
  ) => Promise<Category | null>;
  reorderCategoriesBulk: (orders: ReorderCategoryData[]) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;

  // Utils
  setSelectedCategory: (category: Category | null) => void;
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleCategoryTreeRefresh: () => void;
}

const initialState = {
  categories: [],
  categoryTree: [],
  fullCategoryTree: [],
  selectedCategory: null,
  isLoading: false,
  error: null,
};

export const useCategoryStore = create<CategoryStoreState>((set, get) => ({
  ...initialState,

  // ==================== PUBLIC ACTIONS ====================

  fetchCategories: async () => {
    set({ isLoading: true, error: null });
    try {
      const categories = await categoryService.getAllCategories();
      set({ categories, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchCategoryTree: async () => {
    set({ isLoading: true, error: null });
    try {
      const tree = await categoryService.getCategoryTree();
      set({ categoryTree: tree, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchCategoryBySlug: async (slug) => {
    set({ isLoading: true, error: null });
    try {
      const category = await categoryService.getCategoryBySlug(slug);
      set({ selectedCategory: category, isLoading: false });
      return category;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  fetchCategorySubtree: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const category = await categoryService.getCategorySubtree(id);
      set({ selectedCategory: category, isLoading: false });
      return category;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  fetchCategoryById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const category = await categoryService.getCategoryById(id);
      set({ selectedCategory: category, isLoading: false });
      return category;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  // ==================== MANAGER/ADMIN ACTIONS ====================

  fetchAllCategoriesForManager: async () => {
    set({ isLoading: true, error: null });
    try {
      const categories = await categoryService.getAllCategoriesForManager();
      set({ categories, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  fetchFullCategoryTree: async () => {
    set({ isLoading: true, error: null });
    try {
      const tree = await categoryService.getFullCategoryTree();
      set({ fullCategoryTree: tree, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
    }
  },

  // ==================== ADMIN ACTIONS ====================

  createCategory: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const category = await categoryService.createCategory(data);
      const { categories, categoryTree, fullCategoryTree } = get();
      set({
        categories: [...categories, category],
        categoryTree: await refreshTree(false),
        fullCategoryTree: await refreshTree(true),
        isLoading: false,
      });
      return category;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateCategory: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const category = await categoryService.updateCategory(id, data);
      const { categories, selectedCategory, categoryTree, fullCategoryTree } =
        get();
      set({
        categories: categories.map((c) => (c.id === id ? category : c)),
        selectedCategory:
          selectedCategory?.id === id ? category : selectedCategory,
        categoryTree: await refreshTree(false),
        fullCategoryTree: await refreshTree(true),
        isLoading: false,
      });
      return category;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  reorderCategoriesBulk: async (orders) => {
    set({ isLoading: true, error: null });
    try {
      await categoryService.reorderCategoriesBulk(orders);
      const tree = await categoryService.getCategoryTree();
      const fullTree = await categoryService.getFullCategoryTree();
      set({ categoryTree: tree, fullCategoryTree: fullTree, isLoading: false });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return false;
    }
  },

  deleteCategory: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await categoryService.deleteCategory(id);
      const { categories, selectedCategory, categoryTree, fullCategoryTree } =
        get();
      set({
        categories: categories.filter((c) => c.id !== id),
        selectedCategory: selectedCategory?.id === id ? null : selectedCategory,
        categoryTree: await refreshTree(false),
        fullCategoryTree: await refreshTree(true),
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

  // ==================== UTILS ====================

  setSelectedCategory: (category) => {
    set({ selectedCategory: category });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },

  handleCategoryTreeRefresh: async () => {
    try {
      const [tree, fullTree, categories] = await Promise.all([
        categoryService.getCategoryTree(),
        categoryService.getFullCategoryTree().catch(() => [] as Category[]),
        categoryService.getAllCategories(),
      ]);
      set({
        categoryTree: tree,
        fullCategoryTree: fullTree.length ? fullTree : tree,
        categories,
      });
    } catch {
      /* ignore */
    }
  },
}));

// Helper to refresh trees
async function refreshTree(full: boolean): Promise<Category[]> {
  try {
    if (full) {
      return await categoryService.getFullCategoryTree();
    }
    return await categoryService.getCategoryTree();
  } catch {
    return [];
  }
}
