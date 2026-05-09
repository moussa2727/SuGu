  
// ============================================================================
// TYPES - PRODUCTS
// ============================================================================
// types/product.ts

export interface Product {
  id: string;
  name: string;
  slug: string;
  reference: string | null;
  description: string | null;
  price: number;
  discount: number | null;
  discountPrice: number | null;
  discountStart: Date | null;
  discountEnd: Date | null;
  photoUrl: string;
  photoPublicId: string | null;
  photoMetadata: Record<string, unknown> | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isOutOfStock: boolean;
  totalSold: number;
  averageRating: number;
  reviewCount: number;
  isActive: boolean;
  isDeleted: boolean;
  activatedAt: Date;
  deactivatedAt: Date | null;
  deletedAt: Date | null;
  deactivatedBy: string | null;
  createdBy: string;
  updatedBy: string | null;
  lastStockAlertAt: Date | null;
  managerProfileId: string;
  categoryId: string | null;
  categoryName?: string;
  managerName?: string;
  createdAt: Date;
  updatedAt: Date;
  hasLowStock: boolean;
}

export interface ProductListResponse {
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductDetail extends Product {
  category: {
    id: string;
    name: string;
    slug: string;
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
  relatedProducts: Product[];
}

export interface ProductDashboard {
  summary: {
    totalProducts: number;
    activeProducts: number;
    inactiveProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalValue: number;
  };
  lowStock: Product[];
  topSelling: Product[];
  recentAlerts: StockAlert[];
}

export interface StockAlert {
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  managerEmail: string;
  alertDate: Date;
}

export interface ManagerProductsSummary {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalValue: number;
}

export interface CreateProductData {
  name: string;
  slug?: string;
  reference?: string;
  description?: string;
  price: number;
  photoUrl: string;
  photoPublicId?: string;
  stockQuantity?: number;
  lowStockThreshold?: number;
  discount?: {
    discount?: number;
    discountStart?: string;
    discountEnd?: string;
  };
  categoryId: string;
  tagIds?: string[];
  managerProfileId?: string;
  photoMetadata?: Record<string, unknown>;
}

export interface UpdateProductData {
  id: string;
  name?: string;
  slug?: string;
  reference?: string;
  description?: string;
  price?: number;
  photoUrl?: string;
  discountPrice?: number;
  discountStart?: string;
  discountEnd?: string;
  stockQuantity?: number;
  lowStockThreshold?: number;
  isActive?: boolean;
  categoryId?: string;
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  managerId?: string;
  isActive?: boolean;
  lowStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface StockMovementData {
  quantity: number;
  type: 'ADD' | 'REMOVE';
  reason?: string;
  reference?: string;
}

export interface PriceUpdateData {
  price: number;
  discountPrice?: number | null;
  reason?: string;
}

export interface ProductImage {
  id: string;
  publicId: string;
  url: string;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
  productId: string;
}

export interface CheckAvailabilityResult {
  productId: string;
  available: boolean;
  stock: number;
  canFulfill: boolean;
  shortage: number;
  estimatedRestock: Date | null;
}

export interface ManagerDeactivationResult {
  managerId: string;
  deactivatedAt: Date;
  productsDeactivated: number;
  reason: string;
}

export interface PriceHistory {
  id: string;
  productId: string;
  oldPrice: number;
  newPrice: number;
  oldDiscountPrice: number | null;
  newDiscountPrice: number | null;
  changedBy: string;
  reason: string | null;
  cartImpactAmount: number | null;
  createdAt: Date;
}