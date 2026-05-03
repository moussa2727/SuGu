import { z } from 'zod';

/**
 * Schéma de validation pour la création de produits
 * Basé sur le CreateProductDto du backend - CORRESPONDANCE STRICTE
 */
export const createProductSchema = z.object({
  name: z
    .string()
    .min(2, 'Le nom doit contenir entre 2 et 200 caractères')
    .max(200, 'Le nom doit contenir entre 2 et 200 caractères'),

  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Le slug doit être en kebab-case (ex: mon-produit)'
    )
    .optional(),

  reference: z
    .string()
    .min(1, 'La référence doit contenir au moins 1 caractère')
    .max(100, 'La référence ne peut pas dépasser 100 caractères')
    .optional(),

  description: z.string().optional(),

  price: z.number().min(0.01, 'Le prix doit être supérieur à 0,01'),

  photoUrl: z.string().url('La photo doit être une URL valide'),

  photoPublicId: z.string().optional(),

  stockQuantity: z.number().min(0, 'La quantité ne peut pas être négative'),

  lowStockThreshold: z
    .number()
    .min(0, 'Le seuil ne peut pas être négatif')
    .optional(),

  discount: z
    .object({
      discount: z
        .number()
        .min(0, 'Le discount ne peut pas être négatif')
        .max(100, 'Le discount ne peut pas dépasser 100%')
        .optional(),
      discountStart: z.string().optional(),
      discountEnd: z.string().optional(),
    })
    .optional(),

  discountPrice: z
    .number()
    .min(0, 'Le prix promotionnel ne peut pas être négatif')
    .optional(),

  discountStart: z.string().optional(),

  discountEnd: z.string().optional(),

  categoryId: z.string().uuid('ID de catégorie invalide').optional(),

  tagIds: z.array(z.string().uuid('ID de tag invalide')).optional(),

  managerProfileId: z.string().uuid('ID du manager invalide').optional(),

  photoMetadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Type inféré du schéma de création de produit
 */
export type CreateProductInput = z.infer<typeof createProductSchema>;

/**
 * Schéma pour la mise à jour de produits
 * Basé sur le UpdateProductDto du backend - CORRESPONDANCE STRICTE
 */
export const updateProductSchema = z.object({
  id: z.string().uuid('ID de produit invalide'),

  name: z
    .string()
    .min(2, 'Le nom doit contenir entre 2 et 200 caractères')
    .max(200, 'Le nom doit contenir entre 2 et 200 caractères')
    .optional(),

  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Le slug doit être en kebab-case (ex: mon-produit)'
    )
    .optional(),

  reference: z
    .string()
    .min(1, 'La référence doit contenir au moins 1 caractère')
    .max(100, 'La référence ne peut pas dépasser 100 caractères')
    .optional(),

  description: z.string().optional(),

  price: z.number().min(0.01, 'Le prix doit être supérieur à 0,01').optional(),

  photoUrl: z.string().url('La photo doit être une URL valide').optional(),

  photoPublicId: z.string().optional(),

  stockQuantity: z
    .number()
    .min(0, 'La quantité ne peut pas être négative')
    .optional(),

  lowStockThreshold: z
    .number()
    .min(0, 'Le seuil ne peut pas être négatif')
    .optional(),

  discountPrice: z
    .number()
    .min(0, 'Le prix promotionnel ne peut pas être négatif')
    .optional(),

  discountStart: z.string().optional(),

  discountEnd: z.string().optional(),

  isActive: z.boolean().optional(),
});

/**
 * Type inféré du schéma de mise à jour de produit
 */
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

/**
 * Schéma pour la recherche et filtrage de produits
 * Basé sur le ProductQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const productQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  search: z.string().optional(),
  categoryId: z.string().uuid('ID de catégorie invalide').optional(),
  managerId: z.string().uuid('ID de manager invalide').optional(),
  isActive: z.coerce.boolean().optional(),
  lowStock: z.coerce.boolean().optional(),
  sortBy: z.string().default('createdAt').optional(),
  order: z.enum(['asc', 'desc']).default('desc').optional(),
});

/**
 * Type inféré du schéma de requête produit
 */
export type ProductQueryInput = z.infer<typeof productQuerySchema>;

/**
 * Schéma pour la mise à jour du stock
 * Basé sur le UpdateStockDto du backend - CORRESPONDANCE STRICTE
 */
export const updateStockSchema = z.object({
  quantity: z.number().min(0, 'La quantité ne peut pas être négative'),

  reason: z.string().optional(),
});

/**
 * Type inféré du schéma de mise à jour de stock
 */
export type UpdateStockInput = z.infer<typeof updateStockSchema>;

/**
 * Schéma pour la mise à jour du statut du produit
 * Basé sur le UpdateProductStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const updateProductStatusSchema = z.object({
  isActive: z.boolean(),

  reason: z.string().optional(),
});

/**
 * Type inféré du schéma de mise à jour de statut
 */
export type UpdateProductStatusInput = z.infer<
  typeof updateProductStatusSchema
>;
