import { z } from "zod";
import { PaymentMethod } from "@/src/types/cart.types";

/**
 * Schéma pour ajouter un produit au panier
 * Basé sur AddToCartDto du backend
 */
export const addToCartSchema = z.object({
  productId: z.string().min(1, "L'ID du produit est requis"),
  quantity: z
    .number()
    .int("La quantité doit être un nombre entier")
    .min(1, "La quantité doit être au moins 1")
    .max(100, "La quantité ne peut pas dépasser 100"),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

/**
 * Schéma pour mettre à jour la quantité d'un article
 * Basé sur UpdateCartItemDto du backend
 */
export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .int("La quantité doit être un nombre entier")
    .min(1, "La quantité doit être au moins 1")
    .max(100, "La quantité ne peut pas dépasser 100"),
});

export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

/**
 * Schéma pour convertir le panier en commande
 * Basé sur ConvertToOrderDto du backend
 */
export const convertToOrderSchema = z.object({
  paymentMethod: z
    .enum([PaymentMethod.CASH, PaymentMethod.CARD, PaymentMethod.TRANSFER])
    .optional(),
  shippingAddress: z
    .string()
    .min(5, "L'adresse doit contenir au moins 5 caractères")
    .max(500, "L'adresse ne peut pas dépasser 500 caractères")
    .optional(),
  notes: z
    .string()
    .max(1000, "Les notes ne peuvent pas dépasser 1000 caractères")
    .optional(),
});

export type ConvertToOrderInput = z.infer<typeof convertToOrderSchema>;

// ============================================================================
// Validators pour les fonctionnalités avancées du panier
// ============================================================================

export const promoCodeSchema = z.object({
  promoCode: z
    .string()
    .min(1, "Le code promo est requis")
    .max(50, "Le code promo ne peut pas dépasser 50 caractères")
    .regex(
      /^[A-Z0-9-_]+$/i,
      "Le code promo ne peut contenir que des lettres, chiffres, tirets et underscores",
    ),
});

export type PromoCodeInput = z.infer<typeof promoCodeSchema>;

export const shippingAddressSchema = z.object({
  address: z
    .string()
    .min(10, "L'adresse doit contenir au moins 10 caractères")
    .max(500, "L'adresse ne peut pas dépasser 500 caractères"),
  postalCode: z
    .string()
    .min(3, "Le code postal doit contenir au moins 3 caractères")
    .max(20, "Le code postal ne peut pas dépasser 20 caractères")
    .optional(),
  city: z
    .string()
    .min(2, "La ville doit contenir au moins 2 caractères")
    .max(100, "La ville ne peut pas dépasser 100 caractères")
    .optional(),
  country: z
    .string()
    .min(2, "Le pays doit contenir au moins 2 caractères")
    .max(100, "Le pays ne peut pas dépasser 100 caractères")
    .optional(),
});

export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;

export const productAvailabilitySchema = z.object({
  productId: z.string().min(1, "L'ID du produit est requis"),
  quantity: z
    .number()
    .int("La quantité doit être un nombre entier")
    .min(1, "La quantité doit être au moins 1")
    .max(1000, "La quantité ne peut pas dépasser 1000"),
});

export type ProductAvailabilityInput = z.infer<
  typeof productAvailabilitySchema
>;

// ============================================================================
// Validators pour la gestion des paniers (admin)
// ============================================================================

export const cartQuerySchema = z.object({
  userId: z
    .string()
    .uuid("L'ID utilisateur doit être un UUID valide")
    .optional(),
  minItems: z.number().int().min(0).optional(),
  maxItems: z.number().int().min(1).optional(),
  minAmount: z.number().min(0).optional(),
  maxAmount: z.number().min(0).optional(),
  createdAfter: z
    .string()
    .datetime("La date doit être au format ISO")
    .optional(),
  createdBefore: z
    .string()
    .datetime("La date doit être au format ISO")
    .optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "totalAmount", "totalItems"])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export type CartQueryInput = z.infer<typeof cartQuerySchema>;

// ============================================================================
// Validators pour les réservations de panier
// ============================================================================

export const cartReservationSchema = z.object({
  cartId: z.string().min(1, "L'ID du panier est requis"),
  durationMinutes: z
    .number()
    .int("La durée doit être un nombre entier")
    .min(5, "La durée minimale est de 5 minutes")
    .max(1440, "La durée maximale est de 24 heures (1440 minutes)"),
});

export type CartReservationInput = z.infer<typeof cartReservationSchema>;

// ============================================================================
// Validators pour l'export/import de panier
// ============================================================================

export const cartExportSchema = z.object({
  version: z.string().min(1, "La version est requise"),
  exportedAt: z.string().datetime("La date d'export doit être au format ISO"),
  cart: z.object({
    id: z.string().min(1),
    userId: z.string().min(1),
    items: z.array(
      z.object({
        id: z.string().min(1),
        productId: z.string().min(1),
        productName: z.string().min(1),
        productImage: z.string().url().nullable(),
        quantity: z.number().int().min(1),
        unitPrice: z.number().min(0),
        subtotal: z.number().min(0),
        createdAt: z.string().datetime(),
        updatedAt: z.string().datetime(),
      }),
    ),
    totalItems: z.number().int().min(0),
    totalAmount: z.number().min(0),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
  metadata: z.object({
    userAgent: z.string().optional(),
    platform: z.string().optional(),
  }),
});

export type CartExportInput = z.infer<typeof cartExportSchema>;

// ============================================================================
// Validators pour la validation de panier
// ============================================================================

export const cartValidationSchema = z.object({
  cartId: z.string().min(1, "L'ID du panier est requis").optional(),
  checkStock: z.boolean().default(true),
  checkPrices: z.boolean().default(true),
  checkAvailability: z.boolean().default(true),
});

export type CartValidationInput = z.infer<typeof cartValidationSchema>;

// ============================================================================
// Validators pour la synchronisation de panier
// ============================================================================

export const cartSyncSchema = z.object({
  forceSync: z.boolean().default(false),
  resolveConflicts: z.enum(["local", "server", "merge"]).default("merge"),
});

export type CartSyncInput = z.infer<typeof cartSyncSchema>;

// ============================================================================
// Validators utilitaires
// ============================================================================

export const cartItemIdSchema = z
  .string()
  .min(1, "L'ID de l'article est requis");

export const cartIdSchema = z.string().min(1, "L'ID du panier est requis");

export const productIdSchema = z.string().min(1, "L'ID du produit est requis");

// ============================================================================
// Validators de validation croisée
// ============================================================================

interface CartTotalsInput {
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }>;
  totalItems: number;
  totalAmount: number;
}

interface CartItemIntegrityInput {
  id: string;
  productId: string;
  productName: string;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  createdAt: string;
  updatedAt: string;
}

interface CartCheckoutInput {
  id: string;
  userId: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }>;
  totalItems: number;
  totalAmount: number;
}

export const validateCartTotals = (cart: CartTotalsInput) => {
  const cartSchema = z.object({
    items: z.array(
      z.object({
        id: z.string(),
        quantity: z.number().int().min(1),
        unitPrice: z.number().min(0),
        subtotal: z.number().min(0),
      }),
    ),
    totalItems: z.number().int().min(0),
    totalAmount: z.number().min(0),
  });

  const result = cartSchema.safeParse(cart);
  if (!result.success) {
    return result;
  }

  // Validation croisée des totaux
  const calculatedTotalItems = result.data.items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const calculatedTotalAmount = result.data.items.reduce(
    (sum, item) => sum + item.subtotal,
    0,
  );

  if (calculatedTotalItems !== result.data.totalItems) {
    throw new Error(
      "Le total d'articles ne correspond pas à la somme des quantités",
    );
  }

  if (Math.abs(calculatedTotalAmount - result.data.totalAmount) > 0.01) {
    throw new Error(
      "Le montant total ne correspond pas à la somme des sous-totaux",
    );
  }

  // Validation de la cohérence des sous-totaux
  for (const item of result.data.items) {
    const expectedSubtotal = item.quantity * item.unitPrice;
    if (Math.abs(item.subtotal - expectedSubtotal) > 0.01) {
      throw new Error(`Le sous-total de l'article ${item.id} est incorrect`);
    }
  }

  return result;
};

export const validateCartItemIntegrity = (item: CartItemIntegrityInput) => {
  return z
    .object({
      id: z.string().min(1),
      productId: z.string().min(1),
      productName: z.string().min(1).max(200),
      productImage: z.string().url().nullable(),
      quantity: z.number().int().min(1).max(1000),
      unitPrice: z.number().min(0).max(1000000),
      subtotal: z.number().min(0),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
    })
    .safeParse(item);
};

export const validateCartForCheckout = (cart: CartCheckoutInput) => {
  const baseCart = z.object({
    id: z.string().min(1),
    userId: z.string().min(1),
    items: z
      .array(
        z.object({
          id: z.string().min(1),
          productId: z.string().min(1),
          productName: z.string().min(1),
          quantity: z.number().int().min(1),
          unitPrice: z.number().min(0),
          subtotal: z.number().min(0),
        }),
      )
      .min(1, "Le panier doit contenir au moins un article"),
    totalItems: z.number().int().min(1),
    totalAmount: z.number().min(0.01),
  });

  const result = baseCart.safeParse(cart);
  if (!result.success) {
    return result;
  }

  // Validation supplémentaire pour le checkout
  try {
    validateCartTotals(result.data);
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : "Erreur de validation du panier",
    );
  }

  return result;
};
