import { z } from "zod";
import {
  NotificationType,
  NotificationChannel,
  NotificationStatus,
} from "@/src/types/notifications.types";

/**
 * Schéma de validation pour la création de notifications
 * Basé sur le CreateNotificationDto du backend
 */
export const createNotificationSchema = z.object({
  userId: z.string().uuid("ID d'utilisateur invalide"),

  title: z
    .string()
    .min(3, "Le titre doit contenir au moins 3 caractères")
    .max(200, "Le titre ne peut pas dépasser 200 caractères"),

  content: z
    .string()
    .min(1, "Le contenu est requis")
    .max(1000, "Le contenu ne peut pas dépasser 1000 caractères"),

  type: z.nativeEnum(NotificationType),

  channel: z.nativeEnum(NotificationChannel).default(NotificationChannel.EMAIL),

  data: z.record(z.string(), z.unknown()).optional(),

  status: z.nativeEnum(NotificationStatus).default(NotificationStatus.PENDING),

  readAt: z.string().datetime("Date de lecture invalide").optional(),
  sentAt: z.string().datetime("Date d'envoi invalide").optional(),
});

/**
 * Type inféré du schéma de création de notification
 */
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;

/**
 * Schéma pour la mise à jour de notifications
 * Basé sur le UpdateNotificationDto du backend
 */
export const updateNotificationSchema = z.object({
  title: z
    .string()
    .min(3, "Le titre doit contenir au moins 3 caractères")
    .max(200, "Le titre ne peut pas dépasser 200 caractères")
    .optional(),

  content: z
    .string()
    .min(1, "Le contenu est requis")
    .max(1000, "Le contenu ne peut pas dépasser 1000 caractères")
    .optional(),

  type: z.nativeEnum(NotificationType).optional(),
  channel: z.nativeEnum(NotificationChannel).optional(),
  data: z.record(z.string(), z.unknown()).optional(),
  status: z.nativeEnum(NotificationStatus).optional(),
  readAt: z.string().datetime("Date de lecture invalide").optional(),
  sentAt: z.string().datetime("Date d'envoi invalide").optional(),
});

/**
 * Type inféré du schéma de mise à jour de notification
 */
export type UpdateNotificationInput = z.infer<typeof updateNotificationSchema>;

/**
 * Schéma pour marquer les notifications comme lues
 * Basé sur le MarkReadDto du backend
 */
export const markReadSchema = z.object({
  all: z.boolean().optional(),
  notificationId: z.string().uuid("ID de notification invalide").optional(),
});

/**
 * Type inféré du schéma de marquage comme lu
 */
export type MarkReadInput = z.infer<typeof markReadSchema>;

/**
 * Schéma pour la recherche et filtrage de notifications
 * Basé sur le NotificationQueryDto du backend
 */
export const notificationQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
  type: z.nativeEnum(NotificationType).optional(),
  channel: z.nativeEnum(NotificationChannel).optional(),
  status: z.nativeEnum(NotificationStatus).optional(),
  unreadOnly: z.coerce.boolean().optional(),
});

/**
 * Type inféré du schéma de requête de notification
 */
export type NotificationQueryInput = z.infer<typeof notificationQuerySchema>;

/**
 * Schéma pour les préférences de notification
 */
export const notificationPreferencesSchema = z.object({
  emailNotifications: z.boolean().default(true),
  smsNotifications: z.boolean().default(false),
  pushNotifications: z.boolean().default(true),
  webhookNotifications: z.boolean().default(false),

  enabledTypes: z
    .array(z.enum(["info", "success", "warning", "error", "system"]))
    .default(["info", "warning", "error"]),

  quietHours: z
    .object({
      enabled: z.boolean().default(false),
      start: z
        .string()
        .regex(
          /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
          "Format d'heure invalide (HH:MM)",
        )
        .optional(),
      end: z
        .string()
        .regex(
          /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,
          "Format d'heure invalide (HH:MM)",
        )
        .optional(),
      timezone: z.string().min(1).optional(),
    })
    .optional(),

  frequency: z
    .enum(["immediate", "hourly", "daily", "weekly"])
    .default("immediate"),
  dailyLimit: z.number().min(0).max(100).optional(),
});

/**
 * Type inféré du schéma des préférences de notification
 */
export type NotificationPreferencesInput = z.infer<
  typeof notificationPreferencesSchema
>;
