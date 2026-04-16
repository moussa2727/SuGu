import { z } from "zod";
import {
  createReviewSchema,
  updateReviewSchema,
} from "@/src/validators/reviews/reviews.validator";
import { UserRole } from "@/src/types/auth.types";

/**
 * Schéma pour la création d'un avis via WebSocket
 * Basé sur le ReviewsGateway du backend
 */
export const createReviewPayloadSchema = z.object({
  dto: createReviewSchema,
  userId: z.string().uuid("ID utilisateur invalide"),
});

/**
 * Schéma pour la mise à jour d'un avis via WebSocket
 */
export const updateReviewPayloadSchema = z.object({
  id: z.string().uuid("ID d'avis invalide"),
  dto: updateReviewSchema,
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.nativeEnum(UserRole),
});

/**
 * Schéma pour la suppression d'un avis via WebSocket
 */
export const removeReviewPayloadSchema = z.object({
  id: z.string().uuid("ID d'avis invalide"),
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.nativeEnum(UserRole),
});

/**
 * Types inférés
 */
export type CreateReviewPayload = z.infer<typeof createReviewPayloadSchema>;
export type UpdateReviewPayload = z.infer<typeof updateReviewPayloadSchema>;
export type RemoveReviewPayload = z.infer<typeof removeReviewPayloadSchema>;
