// ============================================================================
// TYPES - CATEGORIES (Corrigé)
// ============================================================================

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  parent?: Category | null;
  children?: Category[];
  _count?: { products: number };
}

export interface CreateCategoryData {
  name: string;
  slug?: string;
  parentId?: string;      // ✅ optionnel, pas nullable dans CreateCategoryDto
  isActive?: boolean;
  sortOrder?: number;
}

export interface UpdateCategoryData {
  name?: string;
  slug?: string;
  parentId?: string | null;  // ✅ nullable: true dans UpdateCategoryDto
  isActive?: boolean;
  sortOrder?: number;
}

export interface ReorderCategoryData {
  id: string;
  sortOrder: number;
}