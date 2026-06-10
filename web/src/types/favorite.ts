// types/favorite.ts
// ============================================================================
// TYPES - FAVORITES
// ============================================================================

export interface FavoriteProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice: number | null;
  photoUrl: string | null;
  stockQuantity: number;
  isOutOfStock: boolean;
}

export interface Favorite {
  id: string;
  productId: string;
  product: FavoriteProduct;
  createdAt: Date;
}

export interface FavoritesListResponse {
  data: Favorite[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SyncFavoritesResult {
  merged: number;
  added: number;
  removed: number;
  total: number;
}

export interface FavoriteCount {
  count: number;
}

export interface AddFavoriteDto {
  productId: string;
}

export interface RemoveFavoriteDto {
  productId: string;
}

export interface SyncFavoritesDto {
  favoriteIds: string[];
}
