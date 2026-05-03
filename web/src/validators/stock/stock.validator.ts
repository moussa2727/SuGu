import { StockMovementType, AlertFrequency } from '@/src/types/stock.types';
import { z } from 'zod';

/**
 * Schéma de validation pour les mouvements de stock
 * Basé sur le StockMovementDto du backend - CORRESPONDANCE STRICTE
 */
export const stockMovementSchema = z.object({
  quantity: z
    .number('La quantité doit être un nombre')
    .min(1, "La quantité doit être positive pour les mouvements d'entrée")
    .max(10000, 'La quantité ne peut pas dépasser 10000'),

  type: z.nativeEnum(StockMovementType),

  reason: z
    .string('La raison doit être une chaîne de caractères')
    .min(1, 'La raison doit contenir au moins 1 caractère')
    .max(200, 'La raison ne peut pas dépasser 200 caractères')
    .optional(),

  reference: z
    .string('La référence doit être une chaîne de caractères')
    .min(1, 'La référence doit contenir au moins 1 caractère')
    .max(100, 'La référence ne peut pas dépasser 100 caractères')
    .optional(),
});

/**
 * Type inféré du schéma de mouvement de stock
 */
export type StockMovementInput = z.infer<typeof stockMovementSchema>;

/**
 * Schéma pour l'ajustement de stock
 * Basé sur le StockAdjustmentDto du backend - CORRESPONDANCE STRICTE
 */
export const stockAdjustmentSchema = z.object({
  newQuantity: z
    .number('La nouvelle quantité doit être un nombre')
    .min(0, 'La quantité ne peut pas être négative')
    .max(10000, 'La quantité ne peut pas dépasser 10000'),

  reason: z
    .string('La raison doit être une chaîne de caractères')
    .min(1, 'La raison doit contenir au moins 1 caractère')
    .max(200, 'La raison ne peut pas dépasser 200 caractères')
    .optional(),
});

/**
 * Type inféré du schéma d'ajustement de stock
 */
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;

/**
 * Schéma pour la configuration des alertes de stock
 * Basé sur le StockAlertConfigDto du backend - CORRESPONDANCE STRICTE
 */
export const stockAlertConfigSchema = z.object({
  defaultThreshold: z
    .number('Le seuil par défaut doit être un nombre')
    .min(1, "Le seuil doit être d'au moins 1")
    .max(1000, 'Le seuil ne peut pas dépasser 1000')
    .optional(),

  enableAlerts: z.boolean('Activer/désactiver les alertes').optional(),

  alertFrequency: z.nativeEnum(AlertFrequency).optional(),

  notifyEmails: z
    .array(z.string().email('Email invalide'))
    .min(1, 'Au moins un email de notification est requis')
    .max(10, 'Maximum 10 emails de notification')
    .optional(),
});

/**
 * Type inféré du schéma de configuration d'alertes
 */
export type StockAlertConfigInput = z.infer<typeof stockAlertConfigSchema>;

/**
 * Schéma pour la recherche dans l'historique des mouvements
 * Basé sur le StockHistoryQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const stockHistoryQuerySchema = z.object({
  productId: z.string().uuid('ID de produit invalide').optional(),

  type: z.nativeEnum(StockMovementType).optional(),

  startDate: z
    .string('Date de début invalide')
    .datetime('Format de date invalide')
    .optional(),

  endDate: z
    .string('Date de fin invalide')
    .datetime('Format de date invalide')
    .optional(),

  page: z.coerce
    .number()
    .int('Le numéro de page doit être un entier')
    .min(1, 'Le numéro de page doit être au moins 1')
    .default(1)
    .optional(),

  limit: z.coerce
    .number()
    .int('La limite doit être un entier')
    .min(1, 'La limite doit être au moins 1')
    .max(100, 'La limite ne peut pas dépasser 100')
    .default(20)
    .optional(),
});

/**
 * Type inféré du schéma de recherche d'historique
 */
export type StockHistoryQueryInput = z.infer<typeof stockHistoryQuerySchema>;

/**
 * Schéma pour la recherche des alertes de stock
 * Basé sur le StockAlertQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const stockAlertQuerySchema = z.object({
  isResolved: z.boolean('Filtrer par statut de résolution').optional(),

  page: z.coerce
    .number()
    .int('Le numéro de page doit être un entier')
    .min(1, 'Le numéro de page doit être au moins 1')
    .default(1)
    .optional(),

  limit: z.coerce
    .number()
    .int('La limite doit être un entier')
    .min(1, 'La limite doit être au moins 1')
    .max(50, 'La limite ne peut pas dépasser 50')
    .default(20)
    .optional(),
});

/**
 * Type inféré du schéma de recherche d'alertes
 */
export type StockAlertQueryInput = z.infer<typeof stockAlertQuerySchema>;

/**
 * Schéma pour la vérification de disponibilité de stock
 */
export const stockAvailabilitySchema = z.object({
  productId: z.string().min(1, "L'ID du produit est requis"),
  quantity: z
    .number()
    .int('La quantité doit être un entier')
    .min(1, 'La quantité doit être au moins 1')
    .max(1000, 'La quantité ne peut pas dépasser 1000'),
});

/**
 * Type inféré du schéma de vérification de disponibilité
 */
export type StockAvailabilityInput = z.infer<typeof stockAvailabilitySchema>;

/**
 * Schéma pour la vérification de disponibilité en lot
 */
export const batchStockCheckSchema = z.object({
  checks: z
    .array(stockAvailabilitySchema)
    .min(1, 'Au moins une vérification est requise')
    .max(50, 'Maximum 50 vérifications par lot'),
});

/**
 * Type inféré du schéma de vérification en lot
 */
export type BatchStockCheckInput = z.infer<typeof batchStockCheckSchema>;
