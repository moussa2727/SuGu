import { z } from 'zod';

/**
 * Schéma pour les paramètres de rapport de ventes via WebSocket
 * Basé sur le AnalyticsGateway du backend
 */
export const salesReportPayloadSchema = z.object({
  days: z.number().min(1).max(365).optional(),
});

/**
 * Schéma pour les paramètres de top produits via WebSocket
 */
export const topProductsPayloadSchema = z.object({
  limit: z.number().min(1).max(100).optional(),
});

/**
 * Types inférés
 */
export type SalesReportPayload = z.infer<typeof salesReportPayloadSchema>;
export type TopProductsPayload = z.infer<typeof topProductsPayloadSchema>;
