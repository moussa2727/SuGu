import { z } from "zod";
import {
  createCompanySchema,
  updateCompanySchema,
} from "@/src/validators//company/company.validator";
import { UserRole } from "@/src/types/auth.types";

/**
 * Schéma pour la création d'une société via WebSocket
 * Basé sur le CompanyGateway du backend
 */
export const createCompanyPayloadSchema = z.object({
  dto: createCompanySchema,
  userId: z.string().uuid("ID utilisateur invalide"),
});

/**
 * Schéma pour la mise à jour d'une société via WebSocket
 */
export const updateCompanyPayloadSchema = z.object({
  id: z.string().uuid("ID de société invalide"),
  dto: updateCompanySchema,
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.nativeEnum(UserRole),
});

/**
 * Schéma pour la suppression d'une société via WebSocket
 */
export const removeCompanyPayloadSchema = z.object({
  id: z.string().uuid("ID de société invalide"),
  userId: z.string().uuid("ID utilisateur invalide"),
  userRole: z.nativeEnum(UserRole),
});

/**
 * Types inférés
 */
export type CreateCompanyPayload = z.infer<typeof createCompanyPayloadSchema>;
export type UpdateCompanyPayload = z.infer<typeof updateCompanyPayloadSchema>;
export type RemoveCompanyPayload = z.infer<typeof removeCompanyPayloadSchema>;
