/**
 * Types pour les catégories
 * Correspondance stricte avec les DTOs backend et le modèle Prisma
 */

// ============================================================================
// Category Entity & Response
// ============================================================================

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
  parentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTree extends Category {
  children: CategoryTree[];
}

// ============================================================================
// DTOs pour les opérations CRUD
// ============================================================================

export interface CreateCategoryData {
  name: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  parentId?: string;
}

export interface UpdateCategoryData {
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  parentId?: string | null;
}

export interface CategoryQuery {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  parentId?: string | null;
}

// ============================================================================
// Réponses API
// ============================================================================

// Le backend retourne Category[] directement pour findAll() et getTree()
export type CategoryListResponse = Category[];
export type CategoryTreeResponse = CategoryTree[];
