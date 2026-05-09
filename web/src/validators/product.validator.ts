  
// ============================================================================
// ZOD VALIDATORS - PRODUCTS
// ============================================================================
// validators/product.validator.ts

import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const discountSchema = z.object({
  discount: z.number().min(0).max(100).optional(),
  discountStart: z.string().optional(),
  discountEnd: z.string().optional(),
});

export const createProductSchema = z.object({
  name: z.string()
    .min(2, 'Le nom doit contenir au moins 2 caractères')
    .max(200, 'Le nom ne peut pas dépasser 200 caractères'),
  slug: z.string()
    .regex(slugRegex, 'Le slug doit être en kebab-case (ex: mon-produit)')
    .optional(),
  reference: z.string().max(100).optional(),
  description: z.string().optional(),
  price: z.number()
    .min(0.01, 'Le prix doit être supérieur à 0'),
  photoUrl: z.string().url('URL de photo invalide'),
  photoPublicId: z.string().optional(),
  stockQuantity: z.number().int().min(0).optional().default(0),
  lowStockThreshold: z.number().int().min(0).optional().default(5),
  discount: discountSchema.optional(),
  categoryId: z.string().uuid('ID de catégorie invalide'),
  tagIds: z.array(z.string().uuid()).optional(),
  managerProfileId: z.string().uuid().optional(),
  photoMetadata: z.record(z.unknown()).optional(),
});

export const updateProductSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(200).optional(),
  slug: z.string().regex(slugRegex).optional(),
  reference: z.string().max(100).optional(),
  description: z.string().optional(),
  price: z.number().min(0.01).optional(),
  photoUrl: z.string().url().optional(),
  discountPrice: z.number().min(0).nullable().optional(),
  discountStart: z.string().optional(),
  discountEnd: z.string().optional(),
  stockQuantity: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  categoryId: z.string().uuid().optional(),
});

export const productQueryParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  search: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional(),
  isActive: z.coerce.boolean().optional(),
  lowStock: z.coerce.boolean().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sortBy: z.enum(['createdAt', 'price', 'name', 'totalSold', 'averageRating']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const stockMovementSchema = z.object({
  quantity: z.number().int().min(1, 'La quantité doit être au moins 1'),
  type: z.enum(['ADD', 'REMOVE'], {
    message: 'Le type doit être ADD ou REMOVE',
  }),
  reason: z.string().optional(),
  reference: z.string().optional(),
});

export const priceUpdateSchema = z.object({
  price: z.number().min(0.01, 'Le prix doit être supérieur à 0'),
  discountPrice: z.number().min(0).nullable().optional(),
  reason: z.string().optional(),
});

export const managerProductFiltersSchema = z.object({
  search: z.string().optional(),
  reference: z.string().optional(),
  isActive: z.boolean().optional(),
  includeDeleted: z.boolean().optional().default(false),
  minStock: z.number().int().min(0).optional(),
  maxStock: z.number().int().min(0).optional(),
  inStock: z.boolean().optional(),
  outOfStock: z.boolean().optional(),
  categoryId: z.string().uuid().optional(),
  hasDiscount: z.boolean().optional(),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(100).optional().default(10),
  sortBy: z.string().optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type CreateProductFormData = z.infer<typeof createProductSchema>;
export type UpdateProductFormData = z.infer<typeof updateProductSchema>;
export type ProductQueryParamsData = z.infer<typeof productQueryParamsSchema>;
export type StockMovementFormData = z.infer<typeof stockMovementSchema>;
export type PriceUpdateFormData = z.infer<typeof priceUpdateSchema>;
export type ManagerProductFiltersData = z.infer<typeof managerProductFiltersSchema>;