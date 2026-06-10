// ============================================================================
// ZOD VALIDATORS - CONTACTS
// ============================================================================
// validators/contact.validator.ts
import { z } from "zod";

export const createContactSchema = z.object({
  firstName: z
    .string()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(50, "Le prénom ne peut pas dépasser 50 caractères")
    .optional(),
  lastName: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(50, "Le nom ne peut pas dépasser 50 caractères")
    .optional(),
  email: z.string().email("Email invalide").min(1, "L'email est requis"),
  message: z
    .string()
    .min(10, "Le message doit contenir au moins 10 caractères")
    .max(2000, "Le message ne peut pas dépasser 2000 caractères"),
});

export const respondContactSchema = z.object({
  response: z
    .string()
    .min(10, "La réponse doit contenir au moins 10 caractères")
    .max(2000, "La réponse ne peut pas dépasser 2000 caractères"),
  markAsRead: z.boolean().optional().default(true),
});

export const contactQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  isRead: z.coerce.boolean().optional(),
  email: z.string().email().optional(),
  search: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  showDeleted: z.coerce.boolean().optional().default(false),
  isReplied: z.coerce.boolean().optional(),
});

export type CreateContactFormData = z.infer<typeof createContactSchema>;
export type RespondContactFormData = z.infer<typeof respondContactSchema>;
export type ContactQueryData = z.infer<typeof contactQuerySchema>;
