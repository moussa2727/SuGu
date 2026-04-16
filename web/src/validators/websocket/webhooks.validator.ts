import { z } from "zod";

/**
 * Types d'événements webhook
 * Basé sur le WebhooksGateway du backend
 */
export enum WebhookEventType {
  PAYMENT_SUCCEEDED = "payment.succeeded",
  PAYMENT_FAILED = "payment.failed",
  PAYMENT_REFUNDED = "payment.refunded",
  PAYMENT_DISPUTE = "payment.dispute",
  ORDER_CREATED = "order.created",
  ORDER_UPDATED = "order.updated",
  ORDER_CANCELLED = "order.cancelled",
  PRODUCT_LOW_STOCK = "product.low_stock",
  PRODUCT_OUT_OF_STOCK = "product.out_of_stock",
}

/**
 * Schéma pour un événement webhook
 */
export const webhookEventSchema = z.object({
  id: z.string(),
  type: z.nativeEnum(WebhookEventType),
  provider: z.enum(["stripe", "orange", "paypal", "system"]),
  timestamp: z
    .string()
    .datetime()
    .transform((val) => new Date(val)),
  payload: z.record(z.string(), z.unknown()),
  signature: z.string().optional(),
});

/**
 * Schéma pour s'abonner aux événements d'une commande
 */
export const subscribeToOrderPayloadSchema = z.object({
  orderId: z.string().uuid("ID de commande invalide"),
});

/**
 * Schéma pour s'abonner aux événements utilisateur
 */
export const subscribeToUserPayloadSchema = z.object({
  userId: z.string().uuid("ID utilisateur invalide"),
});

/**
 * Schéma pour se désabonner d'une room
 */
export const unsubscribePayloadSchema = z.object({
  room: z.string().min(1, "Le nom de la room est requis"),
});

/**
 * Types inférés
 */
export type WebhookEvent = z.infer<typeof webhookEventSchema>;
export type SubscribeToOrderPayload = z.infer<
  typeof subscribeToOrderPayloadSchema
>;
export type SubscribeToUserPayload = z.infer<
  typeof subscribeToUserPayloadSchema
>;
export type UnsubscribePayload = z.infer<typeof unsubscribePayloadSchema>;
