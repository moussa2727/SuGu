  
// ============================================================================
// HOOKS - PRODUCTS
// ============================================================================
// hooks/useProduct.ts

import { useProductStore } from '@/stores/product.store';
import { useCallback } from 'react';
import type { ProductQueryParams, StockMovementData, PriceUpdateData } from '@/types/product';

export const useProduct = () => {
  const {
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
    fetchProducts,
    fetchProductById,
    fetchProductDetails,
    checkAvailability,
    fetchManagerDashboard,
    fetchManagerProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    updateProductStock,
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
    setSelectedProduct,
    clearError,
    reset,
  } = useProductStore();

  const handleFetchProducts = useCallback(async (params?: ProductQueryParams) => {
    await fetchProducts(params);
  }, [fetchProducts]);

  const handleCreateProduct = useCallback(async (
    data: Parameters<typeof createProduct>[0]
  ) => {
    return await createProduct(data);
  }, [createProduct]);

  const handleUpdateProduct = useCallback(async (
    data: Parameters<typeof updateProduct>[0]
  ) => {
    return await updateProduct(data);
  }, [updateProduct]);

  const handleUpdateProductStock = useCallback(async (
    id: string,
    data: StockMovementData
  ) => {
    return await updateProductStock(id, data);
  }, [updateProductStock]);

  const handleUpdateProductPrice = useCallback(async (
    id: string,
    data: PriceUpdateData
  ) => {
    return await updateProductPrice(id, data);
  }, [updateProductPrice]);

  const handleToggleProductStatus = useCallback(async (
    id: string,
    isActive: boolean,
    reason?: string
  ) => {
    return await toggleProductStatus(id, isActive, reason);
  }, [toggleProductStatus]);

  return {
    // State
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
    // Public actions
    fetchProducts: handleFetchProducts,
    fetchProductById,
    fetchProductDetails,
    checkAvailability,
    // Manager actions
    fetchManagerDashboard,
    fetchManagerProducts,
    createProduct: handleCreateProduct,
    updateProduct: handleUpdateProduct,
    deleteProduct,
    updateProductStock: handleUpdateProductStock,
    updateProductPrice: handleUpdateProductPrice,
    // Admin actions
    toggleProductStatus: handleToggleProductStatus,
    hardDeleteProduct,
    fetchGlobalStockAlerts,
    // Images
    fetchProductImages,
    uploadProductImage,
    setPrimaryImage,
    updateImageAltText,
    reorderProductImages,
    deleteProductImage,
    // Utils
    setSelectedProduct,
    clearError,
    reset,
  };
};