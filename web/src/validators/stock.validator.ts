// ============================================================================
// ZOD VALIDATORS - STOCK
// ============================================================================
// validators/stock.validator.ts

import { z } from 'zod';

export const stockMovementSchema = z.object({
  quantity: z.number()
    .int('La quantité doit être un nombre entier')
    .positive('La quantité doit être positive'),
  type: z.enum(['IMPORT', 'ORDER', 'ADJUSTMENT', 'RETURN'], {
    message: 'Type de mouvement invalide',
  }),
  reason: z.string().optional(),
  reference: z.string().optional(),
});

export const stockAdjustmentSchema = z.object({
  newQuantity: z.number()
    .int('La quantité doit être un nombre entier')
    .min(0, 'Le stock ne peut pas être négatif'),
  reason: z.string().optional(),
});

export const stockAlertConfigSchema = z.object({
  enableAlerts: z.boolean().optional(),
  defaultThreshold: z.number()
    .int('Le seuil doit être un nombre entier')
    .min(0, 'Le seuil ne peut pas être négatif')
    .optional(),
  notifyEmails: z.array(z.string().email('Email invalide')).optional(),
  alertFrequency: z.enum(['DAILY', 'WEEKLY', 'REAL_TIME']).optional(),
});

export const stockHistoryQuerySchema = z.object({
  productId: z.string().uuid().optional(),
  type: z.enum(['IMPORT', 'ORDER', 'ADJUSTMENT', 'RETURN']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
});

export const stockAlertQuerySchema = z.object({
  isResolved: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const batchAvailabilitySchema = z.object({
  checks: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
  })).min(1, 'Au moins un produit est requis'),
});

export type StockMovementFormData = z.infer<typeof stockMovementSchema>;
export type StockAdjustmentFormData = z.infer<typeof stockAdjustmentSchema>;
export type StockAlertConfigFormData = z.infer<typeof stockAlertConfigSchema>;
export type StockHistoryQueryData = z.infer<typeof stockHistoryQuerySchema>;
export type StockAlertQueryData = z.infer<typeof stockAlertQuerySchema>;
export type BatchAvailabilityData = z.infer<typeof batchAvailabilitySchema>;