  
// ============================================================================
// STORE - PRODUCTS
// ============================================================================
// stores/product.store.ts

import { create } from 'zustand';
import { productService } from '@/services/product.service';
import type {
  Product,
  ProductDetail,
  ProductDashboard,
  StockAlert,
  ProductQueryParams,
  StockMovementData,
  PriceUpdateData,
  ProductImage,
  CheckAvailabilityResult,
} from '@/types/product';

interface ProductStoreState {
  // State
  products: Product[];
  selectedProduct: Product | null;
  productDetail: ProductDetail | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;
  dashboard: ProductDashboard | null;
  stockAlerts: StockAlert[];
  productImages: ProductImage[];
  availability: CheckAvailabilityResult | null;

  // Public actions
  fetchProducts: (params?: ProductQueryParams) => Promise<void>;
  fetchProductById: (id: string) => Promise<Product | null>;
  fetchProductDetails: (id: string, sessionId?: string) => Promise<ProductDetail | null>;
  checkAvailability: (id: string, quantity?: number) => Promise<CheckAvailabilityResult | null>;

  // Manager actions
  fetchManagerDashboard: () => Promise<ProductDashboard | null>;
  fetchManagerProducts: (includeInactive?: boolean) => Promise<Product[]>;
  createProduct: (data: Parameters<typeof productService.createProduct>[0]) => Promise<Product | null>;
  updateProduct: (data: Parameters<typeof productService.updateProduct>[0]) => Promise<Product | null>;
  deleteProduct: (id: string) => Promise<boolean>;
  updateProductStock: (id: string, data: StockMovementData) => Promise<Product | null>;
  updateProductPrice: (id: string, data: PriceUpdateData) => Promise<Product | null>;

  // Admin actions
  toggleProductStatus: (id: string, isActive: boolean, reason?: string) => Promise<Product | null>;
  hardDeleteProduct: (id: string) => Promise<boolean>;
  fetchGlobalStockAlerts: (threshold?: number) => Promise<StockAlert[]>;

  // Images
  fetchProductImages: (productId: string) => Promise<void>;
  uploadProductImage: (productId: string, file: File, isPrimary?: boolean, altText?: string) => Promise<ProductImage | null>;
  setPrimaryImage: (productId: string, imageId: string) => Promise<ProductImage | null>;
  updateImageAltText: (productId: string, imageId: string, altText: string) => Promise<ProductImage | null>;
  reorderProductImages: (productId: string, imageIds: string[]) => Promise<boolean>;
  deleteProductImage: (productId: string, imageId: string) => Promise<boolean>;

  // Utils
  setSelectedProduct: (product: Product | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  products: [],
  selectedProduct: null,
  productDetail: null,
  total: 0,
  page: 1,
  limit: 20,
  isLoading: false,
  error: null,
  dashboard: null,
  stockAlerts: [],
  productImages: [],
  availability: null,
};

export const useProductStore = create<ProductStoreState>((set, get) => ({
  ...initialState,

  // ==================== PUBLIC ACTIONS ====================


  fetchProducts: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const { page = 1, limit = 20 } = params;
      const response = await productService.getAllProducts({ ...params, page, limit });
      
      let productsData = response;
      if (response && 'data' in response && Array.isArray((response as any).data)) {
        productsData = (response as any).data;
      }
      
      set({
        products: productsData.data || [],
        total: productsData.meta?.total || 0,
        page: productsData.meta?.page || 1,
        limit: productsData.meta?.limit || 20,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  fetchProductById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.getProductById(id);
      set({ selectedProduct: product, isLoading: false });
      return product;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  fetchProductDetails: async (id, sessionId) => {
    set({ isLoading: true, error: null });
    try {
      const detail = await productService.getProductDetails(id, sessionId);
      set({ productDetail: detail, isLoading: false });
      return detail;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  checkAvailability: async (id, quantity = 1) => {
    set({ isLoading: true, error: null });
    try {
      const result = await productService.checkProductAvailability(id, quantity);
      set({ availability: result, isLoading: false });
      return result;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  // ==================== MANAGER ACTIONS ====================

  fetchManagerDashboard: async () => {
    set({ isLoading: true, error: null });
    try {
      const dashboard = await productService.getManagerDashboard();
      set({ dashboard, isLoading: false });
      return dashboard;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  fetchManagerProducts: async (includeInactive = false) => {
    set({ isLoading: true, error: null });
    try {
      const products = await productService.getManagerProducts(includeInactive);
      set({ products, isLoading: false });
      return products;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return [];
    }
  },

  createProduct: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.createProduct(data);
      set({ isLoading: false });
      return product;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  updateProduct: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.updateProduct(data);
      const { products, selectedProduct, productDetail } = get();
      set({
        products: products.map(p => p.id === product.id ? product : p),
        selectedProduct: selectedProduct?.id === product.id ? product : selectedProduct,
        productDetail: productDetail?.id === product.id ? { ...productDetail, ...product } : productDetail,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  deleteProduct: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await productService.deleteProduct(id);
      const { products, total } = get();
      set({
        products: products.filter(p => p.id !== id),
        total: total - 1,
        selectedProduct: get().selectedProduct?.id === id ? null : get().selectedProduct,
        productDetail: get().productDetail?.id === id ? null : get().productDetail,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return false;
    }
  },

  updateProductStock: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.updateProductStock(id, data);
      const { products, selectedProduct, productDetail } = get();
      set({
        products: products.map(p => p.id === id ? product : p),
        selectedProduct: selectedProduct?.id === id ? product : selectedProduct,
        productDetail: productDetail?.id === id ? { ...productDetail, ...product } : productDetail,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  updateProductPrice: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.updateProductPrice(id, data);
      const { products, selectedProduct, productDetail } = get();
      set({
        products: products.map(p => p.id === id ? product : p),
        selectedProduct: selectedProduct?.id === id ? product : selectedProduct,
        productDetail: productDetail?.id === id ? { ...productDetail, ...product } : productDetail,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  // ==================== ADMIN ACTIONS ====================

  toggleProductStatus: async (id, isActive, reason) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.toggleProductStatus(id, isActive, reason);
      const { products, selectedProduct, productDetail } = get();
      set({
        products: products.map(p => p.id === id ? product : p),
        selectedProduct: selectedProduct?.id === id ? product : selectedProduct,
        productDetail: productDetail?.id === id ? { ...productDetail, ...product } : productDetail,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  hardDeleteProduct: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await productService.hardDeleteProduct(id);
      const { products, total } = get();
      set({
        products: products.filter(p => p.id !== id),
        total: total - 1,
        selectedProduct: get().selectedProduct?.id === id ? null : get().selectedProduct,
        productDetail: get().productDetail?.id === id ? null : get().productDetail,
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return false;
    }
  },

  fetchGlobalStockAlerts: async (threshold = 5) => {
    set({ isLoading: true, error: null });
    try {
      const alerts = await productService.getGlobalLowStockAlerts(threshold);
      set({ stockAlerts: alerts, isLoading: false });
      return alerts;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return [];
    }
  },

  // ==================== IMAGES ====================

  fetchProductImages: async (productId) => {
    set({ isLoading: true, error: null });
    try {
      const { images } = await productService.getProductImages(productId);
      set({ productImages: images, isLoading: false });
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
    }
  },

  uploadProductImage: async (productId, file, isPrimary, altText) => {
    set({ isLoading: true, error: null });
    try {
      const image = await productService.uploadProductImage(productId, file, isPrimary, altText);
      const { productImages } = get();
      set({ productImages: [...productImages, image], isLoading: false });
      return image;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  setPrimaryImage: async (productId, imageId) => {
    set({ isLoading: true, error: null });
    try {
      const image = await productService.setPrimaryImage(productId, imageId);
      const { productImages } = get();
      set({
        productImages: productImages.map(img => ({
          ...img,
          isPrimary: img.id === imageId,
        })),
        isLoading: false,
      });
      return image;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  updateImageAltText: async (productId, imageId, altText) => {
    set({ isLoading: true, error: null });
    try {
      const image = await productService.updateImageAltText(productId, imageId, altText);
      const { productImages } = get();
      set({
        productImages: productImages.map(img => img.id === imageId ? image : img),
        isLoading: false,
      });
      return image;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return null;
    }
  },

  reorderProductImages: async (productId, imageIds) => {
    set({ isLoading: true, error: null });
    try {
      await productService.reorderProductImages(productId, imageIds);
      const { productImages } = get();
      const reorderedImages = imageIds.map((id, index) => ({
        ...productImages.find(img => img.id === id)!,
        sortOrder: index,
      }));
      set({ productImages: reorderedImages, isLoading: false });
      return true;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return false;
    }
  },

  deleteProductImage: async (productId, imageId) => {
    set({ isLoading: true, error: null });
    try {
      await productService.deleteProductImage(productId, imageId);
      const { productImages } = get();
      set({
        productImages: productImages.filter(img => img.id !== imageId),
        isLoading: false,
      });
      return true;
    } catch (error) {
      set({ isLoading: false, error: error instanceof Error ? error.message : 'Erreur' });
      return false;
    }
  },

  // ==================== UTILS ====================

  setSelectedProduct: (product) => {
    set({ selectedProduct: product });
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set(initialState);
  },
}));