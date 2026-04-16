/**
 * Types pour les sociétés
 */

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
  verifiedAt?: string;
  verifiedBy?: string;
  totalProducts: number;
  activeProducts: number;
  createdAt: string;
  updatedAt: string;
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
}

export interface UpdateCompanyStatusData {
  isVerified?: boolean;
}

export interface CompanyQuery {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  isVerified?: boolean;
}

export interface CompanyResponse {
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
  verifiedAt?: string;
  verifiedBy?: string;
  totalProducts: number;
  activeProducts: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyListResponse {
  data: CompanyResponse[];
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

// ============================================================================
// Stock Alert Config Types (correspondance stricte avec le backend)
// ============================================================================

export enum AlertFrequency {
  IMMEDIATE = "IMMEDIATE",
  HOURLY = "HOURLY",
  DAILY = "DAILY",
  WEEKLY = "WEEKLY",
}

export interface StockAlertConfig {
  id: string;
  managerProfileId: string;
  defaultThreshold: number;
  enableAlerts: boolean;
  alertFrequency: AlertFrequency;
  notifyEmails: string[];
  lastAlertSent?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateStockAlertConfigData {
  defaultThreshold?: number;
  enableAlerts?: boolean;
  alertFrequency?: AlertFrequency;
  notifyEmails?: string[];
}

// ============================================================================
// Upload Response Types
// ============================================================================

export interface UploadLogoResponse {
  logoUrl: string;
  publicId: string;
}
