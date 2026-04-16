import { ApiProperty } from '@nestjs/swagger';

export class ProductResponseDto {
  @ApiProperty({ example: 'prod-uuid' })
  id!: string;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  name!: string;

  @ApiProperty({ example: 'iphone-15-pro' })
  slug!: string;

  @ApiProperty({ example: 'REF-001', nullable: true })
  reference!: string | null;

  @ApiProperty({ example: 'Description...', nullable: true })
  description!: string | null;

  @ApiProperty({ example: 1199.99, description: 'Prix du produit' })
  price!: number;

  // Promotion
  @ApiProperty({ example: 10, nullable: true, description: '% de réduction' })
  discount!: number | null;

  @ApiProperty({
    example: 899.99,
    nullable: true,
    description: 'Prix promotionnel',
  })
  discountPrice!: number | null;

  @ApiProperty({ example: '2024-12-31T00:00:00.000Z', nullable: true })
  discountStart!: Date | null;

  @ApiProperty({ example: '2025-01-31T00:00:00.000Z', nullable: true })
  discountEnd!: Date | null;

  @ApiProperty({ example: 'https://cloudinary.com/...' })
  photoUrl!: string;

  @ApiProperty({ example: 'cloud_public_id', nullable: true })
  photoPublicId!: string | null;

  @ApiProperty({ example: {}, nullable: true })
  photoMetadata!: Record<string, unknown> | null;

  @ApiProperty({ example: 50 })
  stockQuantity!: number;

  @ApiProperty({ example: 5 })
  lowStockThreshold!: number;

  @ApiProperty({ example: false })
  isOutOfStock!: boolean;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ example: 100 })
  totalSold!: number;

  @ApiProperty({ example: 4.5 })
  averageRating!: number;

  @ApiProperty({ example: 25 })
  reviewCount!: number;

  @ApiProperty({ example: 'manager-uuid' })
  managerProfileId!: string;

  @ApiProperty({ example: 'cat-uuid', nullable: true })
  categoryId!: string | null;

  @ApiProperty({ example: 'Electronics', nullable: true })
  categoryName?: string;

  @ApiProperty({ example: 'Manager Company', nullable: true })
  managerName?: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-02T00:00:00.000Z' })
  updatedAt!: Date;

  // Statut et audit
  @ApiProperty({ example: false })
  isDeleted!: boolean;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  activatedAt!: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', nullable: true })
  deactivatedAt!: Date | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', nullable: true })
  deletedAt!: Date | null;

  @ApiProperty({ example: 'admin-uuid', nullable: true })
  deactivatedBy!: string | null;

  @ApiProperty({ example: 'user-uuid' })
  createdBy!: string;

  @ApiProperty({ example: 'user-uuid', nullable: true })
  updatedBy!: string | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', nullable: true })
  lastStockAlertAt!: Date | null;

  @ApiProperty({ example: false })
  hasLowStock!: boolean;
}

export class ProductListResponseDto {
  @ApiProperty({ type: [ProductResponseDto] })
  data!: ProductResponseDto[];

  @ApiProperty({
    example: {
      total: 100,
      page: 1,
      limit: 10,
      totalPages: 10,
    },
  })
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class StockAlertResponseDto {
  @ApiProperty({ example: 'prod-uuid' })
  productId!: string;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  productName!: string;

  @ApiProperty({ example: 3 })
  currentStock!: number;

  @ApiProperty({ example: 5 })
  threshold!: number;

  @ApiProperty({ example: 'manager@email.com' })
  managerEmail!: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  alertDate!: Date;
}

export class PaginatedStockAlertResponseDto {
  @ApiProperty({ type: [StockAlertResponseDto] })
  data!: StockAlertResponseDto[];

  @ApiProperty()
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class ManagerProductsSummaryDto {
  @ApiProperty({ example: 50 })
  totalProducts!: number;

  @ApiProperty({ example: 45 })
  activeProducts!: number;

  @ApiProperty({ example: 5 })
  inactiveProducts!: number;

  @ApiProperty({ example: 3 })
  lowStockProducts!: number;

  @ApiProperty({ example: 2 })
  outOfStockProducts!: number;

  @ApiProperty({ example: 25000.5 })
  totalValue!: number;
}

export class ProductDetailResponseDto extends ProductResponseDto {
  @ApiProperty({
    example: {
      id: 'cat-uuid',
      name: 'Electronics',
      slug: 'electronics',
    },
    nullable: true,
  })
  category!: {
    id: string;
    name: string;
    slug?: string;
  } | null;

  @ApiProperty({
    example: [
      { id: 'tag-1', name: 'Premium' },
      { id: 'tag-2', name: 'New' },
    ],
  })
  tags!: { id: string; name: string }[];

  @ApiProperty({
    example: [
      { id: 'img-1', url: 'https://...', altText: 'Front', isPrimary: true },
    ],
  })
  images!: {
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
  }[];

  @ApiProperty({
    example: {
      id: 'manager-uuid',
      companyName: 'Manager Company',
      logoUrl: 'https://...',
    },
  })
  manager!: {
    id: string;
    companyName: string;
    logoUrl: string | null;
  };

  @ApiProperty({
    example: {
      average: 4.5,
      count: 25,
      distribution: { '5': 15, '4': 7, '3': 2, '2': 1, '1': 0 },
    },
  })
  reviews!: {
    average: number;
    count: number;
    distribution: Record<number, number>;
  };

  @ApiProperty({ type: [ProductResponseDto] })
  relatedProducts!: ProductResponseDto[];
}

export class ProductDashboardDto {
  @ApiProperty()
  summary!: ManagerProductsSummaryDto;

  @ApiProperty({ type: [ProductResponseDto] })
  lowStock!: ProductResponseDto[];

  @ApiProperty({ type: [ProductResponseDto] })
  topSelling!: ProductResponseDto[];

  @ApiProperty({ type: [StockAlertResponseDto] })
  recentAlerts!: StockAlertResponseDto[];
}

export class ProductStatisticsDto {
  @ApiProperty({ example: 100 })
  totalProducts!: number;

  @ApiProperty({ example: 85 })
  activeProducts!: number;

  @ApiProperty({ example: 15 })
  inactiveProducts!: number;

  @ApiProperty({ example: 10 })
  lowStockCount!: number;

  @ApiProperty({ example: 5 })
  outOfStockCount!: number;

  @ApiProperty({ example: 150.5 })
  averagePrice!: number;

  @ApiProperty({ example: 250000.5 })
  totalStockValue!: number;

  @ApiProperty({
    example: [
      { id: 'prod-1', name: 'Product A', totalSold: 500 },
      { id: 'prod-2', name: 'Product B', totalSold: 300 },
    ],
  })
  topSellingProducts!: {
    id: string;
    name: string;
    totalSold: number;
  }[];

  @ApiProperty({
    example: [
      { categoryId: 'cat-1', categoryName: 'Electronics', count: 50 },
      { categoryId: 'cat-2', categoryName: 'Clothing', count: 30 },
    ],
  })
  categoryDistribution!: {
    categoryId: string;
    categoryName: string;
    count: number;
  }[];
}

export class CascadeDeactivationResultDto {
  @ApiProperty({ example: 'manager-uuid' })
  managerId!: string;

  @ApiProperty({ example: true })
  managerDeactivated!: boolean;

  @ApiProperty({ example: 15 })
  productsDeactivated!: number;

  @ApiProperty({ example: 'Violation des CGV' })
  reason!: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  deactivatedAt!: Date;
}

export class CheckAvailabilityResultDto {
  @ApiProperty({ example: 'prod-uuid' })
  productId!: string;

  @ApiProperty({ example: true })
  available!: boolean;

  @ApiProperty({ example: 50 })
  stock!: number;

  @ApiProperty({ example: true })
  canFulfill!: boolean;

  @ApiProperty({ example: 0 })
  shortage!: number;

  @ApiProperty({ example: '2024-02-01T00:00:00.000Z', nullable: true })
  estimatedRestock!: Date | null;
}

export class ManagerDeactivationResultDto {
  @ApiProperty({ example: 'manager-uuid' })
  managerId!: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  deactivatedAt!: Date;

  @ApiProperty({ example: 15 })
  productsDeactivated!: number;

  @ApiProperty({ example: 'Violation des CGV' })
  reason!: string;
}

export class QuickViewProductDto {
  @ApiProperty({ example: 'prod-uuid' })
  id!: string;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  name!: string;

  @ApiProperty({ example: 999.99 })
  price!: number;

  @ApiProperty({ example: 'https://cloudinary.com/...' })
  photoUrl!: string;

  @ApiProperty({ example: 50 })
  stockQuantity!: number;

  @ApiProperty({ example: false })
  isOutOfStock!: boolean;

  @ApiProperty({ example: 4.5 })
  rating!: number;

  @ApiProperty({ example: 25 })
  reviewCount!: number;
}
