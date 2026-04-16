import { z } from "zod";
import {
  createProductSchema,
  updateProductSchema,
} from "@/src/validators/products/products.validator";

/**
 * Schéma pour la création d'un produit via WebSocket
 * Basé sur le ProductsGateway du backend
 */
export const createProductPayloadSchema = z.object({
  dto: createProductSchema,
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.string().min(1, "Le rôle utilisateur est requis"),
});

/**
 * Schéma pour la mise à jour d'un produit via WebSocket
 */
export const updateProductPayloadSchema = z.object({
  id: z.string().uuid("ID de produit invalide"),
  dto: updateProductSchema,
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.string().min(1, "Le rôle utilisateur est requis"),
});

/**
 * Schéma pour la suppression d'un produit via WebSocket
 */
export const removeProductPayloadSchema = z.object({
  id: z.string().uuid("ID de produit invalide"),
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.string().min(1, "Le rôle utilisateur est requis"),
});

/**
 * Schéma pour la recherche d'un produit via WebSocket
 */
export const findOneProductPayloadSchema = z.object({
  id: z.string().uuid("ID de produit invalide"),
  includeInactive: z.boolean().optional(),
});

/**
 * Types inférés
 */
export type CreateProductPayload = z.infer<typeof createProductPayloadSchema>;
export type UpdateProductPayload = z.infer<typeof updateProductPayloadSchema>;
export type RemoveProductPayload = z.infer<typeof removeProductPayloadSchema>;
export type FindOneProductPayload = z.infer<typeof findOneProductPayloadSchema>;
