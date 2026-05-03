import { OrderStatus, PaymentStatus } from '@/src/types/orders.types';
import { z } from 'zod';

/**
 * Schéma pour un article de commande
 * Basé sur le CreateOrderItemDto du backend - CORRESPONDANCE STRICTE
 */
const orderItemSchema = z.object({
  productId: z.string().uuid('ID du produit invalide'),

  productName: z.string().min(1, 'Le nom du produit est requis'),

  unitPrice: z.number().min(0, 'Le prix unitaire ne peut pas être négatif'),

  quantity: z
    .number()
    .int('La quantité doit être un entier')
    .min(1, 'La quantité doit être au moins 1'),
});

/**
 * Schéma de validation pour la création de commandes
 * Basé sur le CreateOrderDto du backend - CORRESPONDANCE STRICTE
 */
export const createOrderSchema = z.object({
  clientId: z.string().uuid('ID du client invalide'),

  clientName: z.string().min(1, 'Le nom du client est requis'),

  clientPhone: z.string().min(1, 'Le téléphone du client est requis'),

  clientEmail: z.string().email('Email du client invalide'),

  shippingCost: z
    .number()
    .min(0, 'Les frais de livraison ne peuvent pas être négatifs')
    .optional(),

  discount: z.number().min(0, 'La remise ne peut pas être négative').optional(),

  orderStatus: z.nativeEnum(OrderStatus).optional(),

  paymentStatus: z.nativeEnum(PaymentStatus).optional(),

  items: z
    .array(orderItemSchema)
    .min(1, 'La commande doit contenir au moins un article'),
});

/**
 * Type inféré du schéma de création de commande
 */
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

/**
 * Schéma pour la mise à jour de commandes
 * Basé sur le UpdateOrderDto du backend - CORRESPONDANCE STRICTE
 */
export const updateOrderSchema = z.object({
  id: z.string().uuid('ID de commande invalide').optional(),

  clientName: z.string().optional(),

  clientPhone: z.string().optional(),

  clientEmail: z.string().email('Email invalide').optional(),

  shippingCost: z
    .number()
    .min(0, 'Les frais de livraison ne peuvent pas être négatifs')
    .optional(),

  discount: z.number().min(0, 'La remise ne peut pas être négative').optional(),

  orderStatus: z.nativeEnum(OrderStatus).optional(),

  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
});

/**
 * Type inféré du schéma de mise à jour de commande
 */
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;

/**
 * Schéma pour la recherche et filtrage de commandes
 * Basé sur le OrderQueryDto du backend - CORRESPONDANCE STRICTE
 */
export const orderQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  clientId: z.string().uuid('ID du client invalide').optional(),
  orderStatus: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
});

/**
 * Schéma pour la mise à jour du statut de commande
 * Basé sur le UpdateOrderStatusDto du backend - CORRESPONDANCE STRICTE
 */
export const updateOrderStatusSchema = z.object({
  orderStatus: z.nativeEnum(OrderStatus),

  reason: z.string().optional(),
});

/**
 * Type inféré du schéma de mise à jour de statut
 */
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

/**
 * Schéma pour la mise à jour du statut de paiement d'une commande
 * Basé sur le UpdatePaymentStatusDto du backend orders - CORRESPONDANCE STRICTE
 */
export const updateOrderPaymentStatusSchema = z.object({
  paymentStatus: z.nativeEnum(PaymentStatus),
});

/**
 * Type inféré du schéma de mise à jour du statut de paiement d'une commande
 */
export type UpdateOrderPaymentStatusInput = z.infer<
  typeof updateOrderPaymentStatusSchema
>;

/**
 * Type inféré du schéma d'article de commande
 */
export type OrderItemInput = z.infer<typeof orderItemSchema>;
