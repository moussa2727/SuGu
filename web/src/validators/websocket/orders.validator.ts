import { z } from "zod";
import {
  updateOrderStatusSchema,
  updateOrderPaymentStatusSchema,
  updateOrderSchema 
} from "@/src/validators/orders/orders.validator";

/**
 * Schéma pour la mise à jour d'une commande via WebSocket
 * Basé sur le OrdersGateway du backend
 */
export const updateOrderPayloadSchema = z.object({
  id: z.string().uuid("ID de commande invalide"),
  dto: updateOrderSchema,
});

/**
 * Schéma pour la mise à jour du statut d'une commande via WebSocket
 */
export const updateOrderStatusPayloadSchema = z.object({
  id: z.string().uuid("ID de commande invalide"),
  dto: updateOrderStatusSchema,
  changedBy: z.string().uuid("ID de l'utilisateur qui modifie").optional(),
});

/**
 * Schéma pour la mise à jour du statut de paiement d'une commande via WebSocket
 */
export const updateOrderPaymentStatusPayloadSchema = z.object({
  id: z.string().uuid("ID de commande invalide"),
  dto: updateOrderPaymentStatusSchema,
});

/**
 * Types inférés
 */
export type UpdateOrderPayload = z.infer<typeof updateOrderPayloadSchema>;
export type UpdateOrderStatusPayload = z.infer<
  typeof updateOrderStatusPayloadSchema
>;
export type UpdateOrderPaymentStatusPayload = z.infer<
  typeof updateOrderPaymentStatusPayloadSchema
>;
