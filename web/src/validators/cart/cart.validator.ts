import { z } from 'zod';

/**
 * Schéma pour ajouter un produit au panier
 * Basé sur AddToCartDto du backend
 */
export const addToCartSchema = z.object({
  productId: z.string().min(1, "L'ID du produit est requis"),
  quantity: z
    .number()
    .int('La quantité doit être un nombre entier')
    .min(1, 'La quantité doit être au moins 1')
    .max(100, 'La quantité ne peut pas dépasser 100'),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

/**
 * Schéma pour mettre à jour la quantité d'un article
 * Basé sur UpdateCartItemDto du backend
 */
export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .int('La quantité doit être un nombre entier')
    .min(1, 'La quantité doit être au moins 1')
    .max(100, 'La quantité ne peut pas dépasser 100'),
});

export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

// ============================================================================
// Validators utilitaires
// ============================================================================

export const cartItemIdSchema = z
  .string()
  .min(1, "L'ID de l'article est requis");

export const cartIdSchema = z.string().min(1, "L'ID du panier est requis");

export const productIdSchema = z.string().min(1, "L'ID du produit est requis");
