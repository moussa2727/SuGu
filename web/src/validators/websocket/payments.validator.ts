import { z } from "zod";
import { updatePaymentSchema, updatePaymentStatusSchema } from "@/src/validators/payments/payments.validator";
import { PaymentStatus } from "@/src/types/payments.types";

/**
 * Schéma pour la mise à jour d'un paiement via WebSocket
 * Basé sur le PaymentsGateway du backend
 */
export const updatePaymentPayloadSchema = z.object({
  id: z.string().uuid("ID de paiement invalide"),
  dto: updatePaymentSchema,
});

/**
 * Schéma pour la mise à jour du statut d'un paiement via WebSocket
 */
export const updatePaymentStatusPayloadSchema = z.object({
  id: z.string().uuid("ID de paiement invalide"),
  dto: updatePaymentStatusSchema,
});

/**
 * Schéma pour les paramètres de recherche de paiements via WebSocket
 */
export const findAllPaymentsPayloadSchema = z.object({
  page: z.number().min(1).optional(),
  limit: z.number().min(1).max(100).optional(),
  orderId: z.string().uuid("ID de commande invalide").optional(),
  status: z.nativeEnum(PaymentStatus).optional(),
});

/**
 * Types inférés
 */
export type UpdatePaymentPayload = z.infer<typeof updatePaymentPayloadSchema>;
export type UpdatePaymentStatusPayload = z.infer<
  typeof updatePaymentStatusPayloadSchema
>;
export type FindAllPaymentsPayload = z.infer<
  typeof findAllPaymentsPayloadSchema
>;
