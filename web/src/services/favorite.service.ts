// services/favorite.service.ts
// ============================================================================
// SERVICE - FAVORITES (Version corrigée sans wrapper data)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
import type {
  Favorite,
  FavoritesListResponse,
  SyncFavoritesResult,
  FavoriteCount,
  AddFavoriteDto,
  SyncFavoritesDto,
} from "@/src/types/favorite";

class FavoriteService {
  private static instance: FavoriteService;

  static getInstance(): FavoriteService {
    if (!FavoriteService.instance) {
      FavoriteService.instance = new FavoriteService();
    }
    return FavoriteService.instance;
  }

  // ==================== ROUTES AUTHENTIFIÉES ====================

  async getUserFavorites(
    page: number = 1,
    limit: number = 50,
  ): Promise<FavoritesListResponse> {
    return apiClient.get<FavoritesListResponse>("/favorites", { page, limit });
  }

  async addFavorite(dto: AddFavoriteDto): Promise<Favorite> {
    return apiClient.post<Favorite>("/favorites", dto);
  }

  async removeFavorite(productId: string): Promise<void> {
    await apiClient.delete(`/favorites/${productId}`);
  }

  async getFavorites(): Promise<FavoritesListResponse> {
    return apiClient.get<FavoritesListResponse>("/favorites");
  }

  async isFavorite(productId: string): Promise<boolean> {
    const response = await apiClient.get<{ isFavorite: boolean }>(
      `/favorites/check/${productId}`,
    );
    return response.isFavorite;
  }

  async getFavoritesCount(): Promise<number> {
    const response = await apiClient.get<{ count: number }>("/favorites/count");
    return response.count;
  }

  async syncFavorites(dto: SyncFavoritesDto): Promise<SyncFavoritesResult> {
    return apiClient.post<SyncFavoritesResult>("/favorites/sync", dto);
  }

  async mergeFavorites(): Promise<SyncFavoritesResult> {
    return apiClient.post<SyncFavoritesResult>("/favorites/merge");
  }

  // ==================== ROUTES ANONYMES (avec cookie) ====================

  async getAnonymousFavorites(
    page: number = 1,
    limit: number = 50,
  ): Promise<FavoritesListResponse> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(
      `${baseURL}/favorites/anonymous?page=${page}&limit=${limit}`,
      {
        method: "GET",
        credentials: "include",
      },
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.json();
  }

  async addAnonymousFavorite(dto: AddFavoriteDto): Promise<Favorite> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/favorites/anonymous`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(dto),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async removeAnonymousFavorite(productId: string): Promise<void> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    await fetch(`${baseURL}/favorites/anonymous/${productId}`, {
      method: "DELETE",
      credentials: "include",
    });
  }

  async checkAnonymousFavorite(productId: string): Promise<boolean> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(
      `${baseURL}/favorites/anonymous/check/${productId}`,
      {
        method: "GET",
        credentials: "include",
      },
    );

    if (!response.ok) {
      return false;
    }

    const data = (await response.json()) as { isFavorite: boolean };
    return data.isFavorite;
  }

  async getAnonymousFavoriteCount(): Promise<number> {
    const baseURL = process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${baseURL}/favorites/anonymous/count`, {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      return 0;
    }

    const data = (await response.json()) as FavoriteCount;
    return data.count;
  }
}

export const favoriteService = FavoriteService.getInstance();
