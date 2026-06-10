// ============================================================================
// ZOD VALIDATORS - CART
// ============================================================================
// validators/cart.validator.ts
import { z } from "zod";

export const addToCartSchema = z.object({
  productId: z.string().uuid("ID de produit invalide"),
  quantity: z
    .number()
    .int("La quantité doit être un nombre entier")
    .min(1, "La quantité doit être au moins 1")
    .max(100, "La quantité ne peut pas dépasser 100"),
});

export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .int("La quantité doit être un nombre entier")
    .min(1, "La quantité doit être au moins 1")
    .max(100, "La quantité ne peut pas dépasser 100"),
});

export const mergeCartsSchema = z.object({
  sessionId: z.string().min(1, "Session ID requis"),
});

export type AddToCartFormData = z.infer<typeof addToCartSchema>;
export type UpdateCartItemFormData = z.infer<typeof updateCartItemSchema>;
