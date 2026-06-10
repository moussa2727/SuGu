// ============================================================================
// ZOD VALIDATORS - FAVORITES
// ============================================================================
// validators/favorites.validator.ts
import { z } from "zod";

export const addFavoriteSchema = z.object({
  productId: z.string().uuid("ID de produit invalide"),
});

export const removeFavoriteSchema = z.object({
  productId: z.string().uuid("ID de produit invalide"),
});

export const syncFavoritesSchema = z.object({
  favoriteIds: z
    .array(z.string().uuid("ID de produit invalide"))
    .max(500, "Le nombre de favoris ne peut pas dépasser 500"),
});

export const favoritesQueryParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type AddFavoriteFormData = z.infer<typeof addFavoriteSchema>;
export type RemoveFavoriteFormData = z.infer<typeof removeFavoriteSchema>;
export type SyncFavoritesFormData = z.infer<typeof syncFavoritesSchema>;
export type FavoritesQueryParamsData = z.infer<
  typeof favoritesQueryParamsSchema
>;
