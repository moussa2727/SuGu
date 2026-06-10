// hooks/useProduct.ts
// ============================================================================

import { useProductStore } from "@/src/stores/product.store";
import { useCallback, useEffect } from "react";
import { useProductsWs } from "./useWs";
import type {
  ProductQueryParams,
  PriceUpdateData,
  CreateProductData,
  UpdateProductData,
} from "@/src/types/product";

/** Déclare le produit suivi pour les événements WS /products */
export function useProductWatch(productId?: string) {
  const setWatchedProductId = useProductStore((s) => s.setWatchedProductId);

  useEffect(() => {
    if (productId) {
      setWatchedProductId(productId);
      return () => setWatchedProductId(null);
    }
  }, [productId, setWatchedProductId]);
}

export const useProduct = () => {
  const {
    products,
    currentProduct,
    currentProductDetails,
    total,
    page,
    limit,
    isLoading,
    error,
    dashboard,
    stockAlerts,
    productImages,
    availability,
    fetchProducts,
    fetchProductById,
    fetchProductBySlug,
    fetchProductDetails,
    checkAvailability,
    fetchManagerDashboard,
    fetchManagerProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    updateProductPrice,
    toggleProductStatus,
    hardDeleteProduct,
    fetchGlobalStockAlerts,
    fetchProductImages,
    uploadProductImage,
    setPrimaryImage,
    updateImageAltText,
    reorderProductImages,
    deleteProductImage,
    setCurrentProduct,
    clearError,
    reset,
  } = useProductStore();

  const { isConnected } = useProductsWs();

  useEffect(() => {
    if (isConnected) {
      fetchProducts();
    }
  }, [isConnected, fetchProducts]);

  // WS : WsProvider → product.store

  const selectedProduct = currentProduct;
  const productDetail = currentProductDetails;
  const setSelectedProduct = setCurrentProduct;

  const handleFetchProducts = useCallback(
    async (params?: ProductQueryParams) => {
      await fetchProducts(params);
    },
    [fetchProducts],
  );

  const handleCreateProduct = useCallback(
    async (data: CreateProductData) => createProduct(data),
    [createProduct],
  );

  const handleUpdateProduct = useCallback(
    async (data: UpdateProductData) => updateProduct(data),
    [updateProduct],
  );

  const handleUpdateProductPrice = useCallback(
    async (id: string, data: PriceUpdateData) => updateProductPrice(id, data),
    [updateProductPrice],
  );

  const handleToggleProductStatus = useCallback(
    async (id: string, isActive: boolean, reason?: string) =>
      toggleProductStatus(id, isActive, reason),
    [toggleProductStatus],
  );

  return {
    products,
    selectedProduct,
    productDetail,
    total,
    page,
    limit,
    isLoading,
    error,
    dashboard,
    stockAlerts,
    productImages,
    availability,
    isWsConnected: isConnected,
    fetchProducts: handleFetchProducts,
    fetchProductById,
    fetchProductBySlug,
    fetchProductDetails,
    checkAvailability,
    fetchManagerDashboard,
    fetchManagerProducts,
    createProduct: handleCreateProduct,
    updateProduct: handleUpdateProduct,
    deleteProduct,
    updateProductPrice: handleUpdateProductPrice,
    toggleProductStatus: handleToggleProductStatus,
    hardDeleteProduct,
    fetchGlobalStockAlerts,
    fetchProductImages,
    uploadProductImage,
    setPrimaryImage,
    updateImageAltText,
    reorderProductImages,
    deleteProductImage,
    setSelectedProduct,
    clearError,
    reset,
  };
};
