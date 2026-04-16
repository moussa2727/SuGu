import { z } from "zod";
import {
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
} from "@/src/types/payments.types";

/**
 * Schéma de validation pour la création de paiements
 * Basé sur le CreatePaymentDto du backend - CORRESPONDANCE STRICTE
 */
export const createPaymentSchema = z.object({
  orderId: z.string().uuid("ID de commande invalide"),

  amount: z.number().min(0, "Le montant ne peut pas être négatif"),

  currency: z.string().optional(),

  method: z.nativeEnum(PaymentMethod),

  provider: z.nativeEnum(PaymentProvider).optional(),

  status: z.nativeEnum(PaymentStatus).optional(),

  transactionRef: z.string().optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Type inféré du schéma de création de paiement
 */
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

/**
 * Schéma pour la mise à jour de paiements
 * Basé sur le UpdatePaymentDto du backend - CORRESPONDANCE STRICTE
 */
export const updatePaymentSchema = z.object({
  id: z.string().uuid("ID de paiement invalide").optional(),

  amount: z.number().min(0, "Le montant ne peut pas être négatif").optional(),

  currency: z.string().optional(),

  method: z.nativeEnum(PaymentMethod).optional(),

  provider: z.nativeEnum(PaymentProvider).optional(),

  transactionRef: z.string().optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Type inféré du schéma de mise à jour de paiement
 */
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;

/**
 * Schéma pour la mise à jour du statut de paiement
 * Basé sur le UpdatePaymentStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const updatePaymentStatusSchema = z.object({
  status: z.nativeEnum(PaymentStatus),
});

/**
 * Type inféré du schéma de mise à jour de statut
 */
export type UpdatePaymentStatusInput = z.infer<
  typeof updatePaymentStatusSchema
>;
