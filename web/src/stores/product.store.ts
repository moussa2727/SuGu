// stores/product.store.ts
import { productService } from "@/src/services/product.service";
import type {
  Product,
  ProductDetail,
  ProductQueryParams,
  ProductDashboard,
  StockAlert,
  CreateProductData,
  UpdateProductData,
  PriceUpdateData,
  ProductImage,
  CheckAvailabilityResult,
} from "@/src/types/product";
import { create } from "zustand";

interface ProductStoreState {
  products: Product[];
  currentProduct: Product | null;
  currentProductDetails: ProductDetail | null;
  productImages: ProductImage[];
  availability: CheckAvailabilityResult | null;
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  error: string | null;
  dashboard: ProductDashboard | null;
  stockAlerts: StockAlert[];

  fetchProducts: (params?: ProductQueryParams) => Promise<void>;
  fetchProductById: (id: string) => Promise<Product | null>;
  fetchProductBySlug: (slug: string) => Promise<Product | null>;
  fetchProductDetails: (id: string) => Promise<ProductDetail | null>;
  checkAvailability: (
    id: string,
    quantity?: number,
  ) => Promise<CheckAvailabilityResult | null>;
  fetchManagerProducts: (forceRefresh?: boolean) => Promise<void>;
  fetchManagerDashboard: () => Promise<void>;
  fetchGlobalStockAlerts: () => Promise<void>;
  createProduct: (data: CreateProductData) => Promise<Product | null>;
  updateProduct: (data: UpdateProductData) => Promise<Product | null>;
  deleteProduct: (id: string) => Promise<boolean>;
  updateProductPrice: (
    id: string,
    data: PriceUpdateData,
  ) => Promise<Product | null>;
  toggleProductStatus: (
    id: string,
    isActive: boolean,
    reason?: string,
  ) => Promise<Product | null>;
  hardDeleteProduct: (id: string) => Promise<boolean>;
  fetchProductImages: (productId: string) => Promise<void>;
  uploadProductImage: (
    productId: string,
    file: File,
    isPrimary?: boolean,
    altText?: string,
  ) => Promise<ProductImage | null>;
  setPrimaryImage: (
    productId: string,
    imageId: string,
  ) => Promise<ProductImage | null>;
  updateImageAltText: (
    productId: string,
    imageId: string,
    altText: string,
  ) => Promise<ProductImage | null>;
  reorderProductImages: (
    productId: string,
    imageIds: string[],
  ) => Promise<boolean>;
  deleteProductImage: (productId: string, imageId: string) => Promise<boolean>;
  watchedProductId: string | null;
  setWatchedProductId: (productId: string | null) => void;
  setCurrentProduct: (product: Product | null) => void;
  clearError: () => void;
  reset: () => void;

  /** WebSocket (WsProvider) */
  handleProductWsEvent: (productId?: string) => void;
}

export const useProductStore = create<ProductStoreState>((set, get) => ({
  // Initial state
  products: [],
  currentProduct: null,
  currentProductDetails: null,
  total: 0,
  page: 1,
  limit: 20,
  isLoading: false,
  error: null,
  productImages: [],
  availability: null,
  watchedProductId: null,
  dashboard: null,
  stockAlerts: [],

  fetchProducts: async (params: ProductQueryParams = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await productService.getAllProducts(params);
      set({
        products: response.data || [],
        total: response.meta?.total || 0,
        page: response.meta?.page || 1,
        limit: response.meta?.limit || 20,
        isLoading: false,
      });
    } catch (error) {
      console.error("fetchProducts error:", error);
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des produits",
      });
    }
  },

  fetchProductById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.getProductById(id);
      set({ currentProduct: product, isLoading: false });
      return product;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Produit non trouvé",
      });
      return null;
    }
  },

  fetchProductBySlug: async (slug: string) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.getProductBySlug(slug);
      set({ currentProduct: product, isLoading: false });
      return product;
    } catch (error) {
      console.error("fetchProductBySlug error:", error);
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Produit non trouvé",
      });
      return null;
    }
  },

  fetchProductDetails: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const details = await productService.getProductDetails(id);
      set({ currentProductDetails: details, isLoading: false });
      return details;
    } catch (error) {
      console.error("fetchProductDetails error:", error);
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Détails du produit non disponibles",
      });
      return null;
    }
  },

  fetchManagerProducts: async (forceRefresh = false) => {
    set({ isLoading: true, error: null });
    try {
      const response =
        await productService.getManagerProductsSimple(forceRefresh);
      set({
        products: response.data || [],
        total: response.meta?.total || 0,
        page: response.meta?.page || 1,
        limit: response.meta?.limit || 20,
        isLoading: false,
      });
    } catch (error) {
      console.error("fetchManagerProducts error:", error);
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des produits du manager",
      });
    }
  },

  fetchManagerDashboard: async () => {
    set({ isLoading: true, error: null });
    try {
      const dashboard = await productService.getManagerDashboard();
      set({ dashboard, isLoading: false });
    } catch (error) {
      console.error("fetchManagerDashboard error:", error);
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement du dashboard manager",
      });
    }
  },

  fetchGlobalStockAlerts: async () => {
    set({ isLoading: true, error: null });
    try {
      const alerts = await productService.getGlobalStockAlerts();
      set({ stockAlerts: alerts, isLoading: false });
    } catch (error) {
      console.error("fetchGlobalStockAlerts error:", error);
      set({
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors du chargement des alertes de stock",
      });
    }
  },

  checkAvailability: async (id, quantity = 1) => {
    try {
      const result = await productService.checkProductAvailability(
        id,
        quantity,
      );
      set({ availability: result });
      return result;
    } catch {
      return null;
    }
  },

  createProduct: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.createProduct(data);
      set({ products: [product, ...get().products], isLoading: false });
      return product;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  updateProduct: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.updateProduct(data);
      const { products, currentProduct } = get();
      set({
        products: products.map((p) => (p.id === product.id ? product : p)),
        currentProduct:
          currentProduct?.id === product.id ? product : currentProduct,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  deleteProduct: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await productService.deleteProduct(id);
      const { products, currentProduct } = get();
      set({
        products: products.filter((p) => p.id !== id),
        currentProduct: currentProduct?.id === id ? null : currentProduct,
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

  updateProductPrice: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.updateProductPrice(id, data);
      const { products, currentProduct } = get();
      set({
        products: products.map((p) => (p.id === id ? product : p)),
        currentProduct: currentProduct?.id === id ? product : currentProduct,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  toggleProductStatus: async (id, isActive, reason) => {
    set({ isLoading: true, error: null });
    try {
      const product = await productService.toggleProductStatus(
        id,
        isActive,
        reason,
      );
      const { products, currentProduct } = get();
      set({
        products: products.map((p) => (p.id === id ? product : p)),
        currentProduct: currentProduct?.id === id ? product : currentProduct,
        isLoading: false,
      });
      return product;
    } catch (error) {
      set({
        isLoading: false,
        error: error instanceof Error ? error.message : "Erreur",
      });
      return null;
    }
  },

  hardDeleteProduct: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await productService.hardDeleteProduct(id);
      const { products, currentProduct } = get();
      set({
        products: products.filter((p) => p.id !== id),
        currentProduct: currentProduct?.id === id ? null : currentProduct,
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

  fetchProductImages: async (productId) => {
    try {
      const res = await productService.getProductImages(productId);
      set({ productImages: res.images });
    } catch {
      set({ productImages: [] });
    }
  },

  uploadProductImage: async (productId, file, isPrimary, altText) => {
    try {
      const image = await productService.uploadProductImage(
        productId,
        file,
        isPrimary,
        altText,
      );
      set({ productImages: [...get().productImages, image] });
      return image;
    } catch {
      return null;
    }
  },

  setPrimaryImage: async (productId, imageId) => {
    try {
      const image = await productService.setPrimaryImage(productId, imageId);
      await get().fetchProductImages(productId);
      return image;
    } catch {
      return null;
    }
  },

  updateImageAltText: async (productId, imageId, altText) => {
    try {
      return await productService.updateImageAltText(
        productId,
        imageId,
        altText,
      );
    } catch {
      return null;
    }
  },

  reorderProductImages: async (productId, imageIds) => {
    try {
      await productService.reorderProductImages(productId, imageIds);
      await get().fetchProductImages(productId);
      return true;
    } catch {
      return false;
    }
  },

  deleteProductImage: async (productId, imageId) => {
    try {
      await productService.deleteProductImage(productId, imageId);
      set({
        productImages: get().productImages.filter((i) => i.id !== imageId),
      });
      return true;
    } catch {
      return false;
    }
  },

  setWatchedProductId: (productId) => {
    set({ watchedProductId: productId });
  },

  setCurrentProduct: (product) => {
    set({ currentProduct: product });
  },

  handleProductWsEvent: (productId) => {
    const {
      watchedProductId,
      currentProduct,
      fetchProducts,
      fetchProductById,
      fetchGlobalStockAlerts,
    } = get();
    const targetId = productId ?? watchedProductId ?? undefined;
    if (
      targetId &&
      (currentProduct?.id === targetId || watchedProductId === targetId)
    ) {
      void fetchProductById(targetId);
    }
    void fetchProducts();
    void fetchGlobalStockAlerts();
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set({
      products: [],
      currentProduct: null,
      currentProductDetails: null,
      productImages: [],
      availability: null,
      total: 0,
      page: 1,
      limit: 20,
      isLoading: false,
      error: null,
      watchedProductId: null,
      dashboard: null,
      stockAlerts: [],
    });
  },
}));
