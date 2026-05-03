/**
 * Types pour les produits
 * Correspondance stricte avec les DTOs backend
 */

// ============================================================================
// Product Entity & Response
// ============================================================================

export interface Product {
  id: string;
  name: string;
  slug: string;
  reference: string | null;
  description: string | null;
  price: number;

  // Promotion
  discount: number | null;
  discountPrice: number | null;
  discountStart: string | null;
  discountEnd: string | null;

  photoUrl: string;

  // Métadonnées images
  photoPublicId: string | null;
  photoMetadata: Record<string, unknown> | null;

  stockQuantity: number;
  lowStockThreshold: number;
  isOutOfStock: boolean;
  isActive: boolean;
  totalSold: number;
  averageRating: number;
  reviewCount: number;
  managerProfileId: string;
  categoryId: string | null;
  categoryName?: string;
  managerName?: string;
  createdAt: string;
  updatedAt: string;

  // Statut et audit
  isDeleted: boolean;
  activatedAt: string;
  deactivatedAt: string | null;
  deletedAt: string | null;
  deactivatedBy: string | null;
  createdBy: string;
  updatedBy: string | null;
  lastStockAlertAt: string | null;

  hasLowStock: boolean;
}

export interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  reference: string | null;
  description: string | null;
  price: number;

  // Promotion
  discount: number | null;
  discountPrice: number | null;
  discountStart: string | null;
  discountEnd: string | null;

  photoUrl: string;

  // Métadonnées images
  photoPublicId: string | null;
  photoMetadata: Record<string, unknown> | null;

  stockQuantity: number;
  lowStockThreshold: number;
  isOutOfStock: boolean;
  isActive: boolean;
  totalSold: number;
  averageRating: number;
  reviewCount: number;
  managerProfileId: string;
  categoryId: string | null;
  categoryName?: string;
  managerName?: string;
  createdAt: string;
  updatedAt: string;

  // Statut et audit
  isDeleted: boolean;
  activatedAt: string;
  deactivatedAt: string | null;
  deletedAt: string | null;
  deactivatedBy: string | null;
  createdBy: string;
  updatedBy: string | null;
  lastStockAlertAt: string | null;

  hasLowStock: boolean;
}

export interface ProductListResponse {
  data: ProductResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductDetailResponse extends ProductResponse {
  category: {
    id: string;
    name: string;
    slug?: string;
  } | null;
  tags: { id: string; name: string }[];
  images: {
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
  }[];
  manager: {
    id: string;
    companyName: string;
    logoUrl: string | null;
  };
  reviews: {
    average: number;
    count: number;
    distribution: Record<number, number>;
  };
}

// ============================================================================
// Create/Update Data
// ============================================================================

export interface CreateProductData {
  name: string;
  slug?: string;
  reference?: string;
  description?: string;
  price: number;
  photoUrl: string;
  photoPublicId?: string;
  stockQuantity: number;
  lowStockThreshold?: number;
  discount?: {
    discount?: number;
    discountStart?: string;
    discountEnd?: string;
  };
  discountPrice?: number;
  discountStart?: string;
  discountEnd?: string;
  categoryId?: string;
  tagIds?: string[];
  managerProfileId?: string;
  photoMetadata?: Record<string, unknown>;
}

export interface UpdateProductData {
  id?: string;
  name?: string;
  slug?: string;
  reference?: string;
  description?: string;
  price?: number;
  photoUrl?: string;
  photoPublicId?: string;
  stockQuantity?: number;
  lowStockThreshold?: number;
  discountPrice?: number;
  discountStart?: string;
  discountEnd?: string;
}

export interface UpdateStockData {
  quantity: number;
  reason?: string;
}

export interface UpdateProductStatusData {
  isActive: boolean;
  reason?: string;
}

// ============================================================================
// Query & Filters
// ============================================================================

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  managerId?: string;
  isActive?: boolean;
  lowStock?: boolean;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface SearchProductsQuery {
  q?: string;
  limit?: number;
}

export interface FilterProductsQuery {
  categoryId?: string;
  priceRange?: [number, number];
  inStock?: boolean;
  onSale?: boolean;
  minRating?: number;
}

export interface ProductFilters {
  managerId?: string;
  categoryId?: string;
  isActive?: boolean;
  lowStock?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ============================================================================
// Stock & Stats
// ============================================================================

export interface StockAlert {
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  managerEmail: string;
  alertDate: string;
}

export interface PaginatedStockAlertResponse {
  data: StockAlert[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ManagerProductsSummary {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalValue: number;
}

export interface UploadProductImageResponse {
  url: string;
  publicId: string;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Dashboard & Admin Types
// ============================================================================

export interface ProductDashboard {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalValueHT: number;
  totalValueTTC: number;
  recentProducts: ProductResponse[];
  stockAlerts: StockAlert[];
  salesStats?: {
    today: number;
    thisWeek: number;
    thisMonth: number;
  };
}

export interface ManagerDeactivationResult {
  managerId: string;
  deactivatedAt: Date;
  deactivatedCount: number;
}

export interface CheckAvailabilityResult {
  productId: string;
  available: boolean;
  stock: number;
  canFulfill: boolean;
  shortage: number;
  estimatedRestock: string | null;
  message?: string;
}
