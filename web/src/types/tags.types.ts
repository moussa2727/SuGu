/**
 * Types pour les tags
 * Correspondance stricte avec les DTOs backend et le modèle Prisma
 */

// ============================================================================
// Tag Entity & Response
// ============================================================================

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

// ============================================================================
// Product-Tag Relations
// ============================================================================

export interface ProductTag {
  productId: string;
  tagId: string;
  product: {
    id: string;
    name: string;
    slug: string;
  };
  tag: Tag;
}

// ============================================================================
// DTOs pour les opérations CRUD
// ============================================================================

export interface CreateTagData {
  name: string;
  slug?: string;
}

export interface UpdateTagData {
  name?: string;
  slug?: string;
}

export interface TagQuery {
  page?: number;
  limit?: number;
  search?: string;
}

// ============================================================================
// Réponses API
// ============================================================================

// Le backend retourne Tag[] directement pour findAll()
export type TagListResponse = Tag[];
export type ProductTagsResponse = Tag[];
