  
// ============================================================================
// ZOD VALIDATORS - ORDER
// ============================================================================
// validators/order.validator.ts

import { z } from 'zod';

export const createOrderItemSchema = z.object({
  productId: z.string().uuid('ID de produit invalide'),
  productName: z.string().min(1, 'Le nom du produit est requis'),
  unitPrice: z.number().min(0, 'Le prix unitaire ne peut pas être négatif'),
  quantity: z.number()
    .int('La quantité doit être un nombre entier')
    .min(1, 'La quantité doit être au moins 1'),
});

export const createOrderSchema = z.object({
  clientId: z.string().uuid('ID client invalide'),
  clientName: z.string().min(1, 'Le nom du client est requis'),
  clientPhone: z.string().min(1, 'Le téléphone du client est requis'),
  clientEmail: z.string().email('Email client invalide'),
  shippingCost: z.number().min(0).optional().default(0),
  discount: z.number().min(0).optional().default(0),
  notes: z.string().optional(),
  orderStatus: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  items: z.array(createOrderItemSchema).min(1, 'Au moins un article est requis'),
});

export const updateOrderSchema = z.object({
  clientName: z.string().min(1).optional(),
  clientPhone: z.string().min(1).optional(),
  clientEmail: z.string().email().optional(),
  shippingCost: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  notes: z.string().optional(),
  orderStatus: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
});

export const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  reason: z.string().max(300).optional(),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']),
});

export const orderQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  clientId: z.string().uuid().optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  sortBy: z.enum(['createdAt', 'totalAmount', 'updatedAt']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const commissionQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).optional().default(14),
});

export type CreateOrderFormData = z.infer<typeof createOrderSchema>;
export type UpdateOrderFormData = z.infer<typeof updateOrderSchema>;
export type UpdateOrderStatusFormData = z.infer<typeof updateOrderStatusSchema>;
export type UpdatePaymentStatusFormData = z.infer<typeof updatePaymentStatusSchema>;
export type OrderQueryData = z.infer<typeof orderQuerySchema>;
export type CommissionQueryData = z.infer<typeof commissionQuerySchema>;