// ============================================================================
// TYPES - COMPANY (Corrigé)
// ============================================================================

export interface Company {
  id: string;
  userId: string;
  companyName: string;
  companySlug: string;
  logoUrl?: string;
  description?: string;
  address?: string;
  city?: string;
  country: string;
  website?: string;
  siret?: string;
  isVerified: boolean;
  verifiedAt?: Date;
  verifiedBy?: string;
  commissionRate: number;
  isActive: boolean;
  companyIsActive: boolean;
  totalProducts: number;
  activeProducts: number;
  averageRating: number;
  ratedProductCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CompanyListResponse {
  data: Company[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CompanyStats {
  companyId: string;
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalValueHT: number;
  totalValueTTC: number;
}

export interface CreateCompanyData {
  companyName: string;
  companySlug?: string;
  logoUrl?: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  website?: string;
  siret?: string;
  commissionRate: number; // ✅ obligatoire, pas optionnel
}

export interface UpdateCompanyData {
  companyName?: string;
  companySlug?: string;
  logoUrl?: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  website?: string;
  siret?: string;
  commissionRate?: number; // ✅ optionnel, ADMIN uniquement
}

export interface UpdateCompanyStatusData {
  isVerified?: boolean;
  reason?: string;
}

export interface CompanyQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  isVerified?: boolean;
  includeInactive?: boolean; // ✅ correspond au DTO backend
}
