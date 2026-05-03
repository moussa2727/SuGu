import { QueueName } from '@/src/types/queue-admin.types';
import { z } from 'zod';

/**
 * Schéma de validation pour la gestion des queues (ADMIN UNIQUEMENT)
 * Correspondance stricte avec les endpoints backend admin/queues
 */

/**
 * Schéma pour le nom de la queue
 */
export const queueNameSchema = z.nativeEnum(QueueName, {
  message: 'Nom de queue invalide',
});

/**
 * Type inféré du schéma de nom de queue
 */
export type QueueNameInput = z.infer<typeof queueNameSchema>;

/**
 * Schéma pour les actions de gestion de queue
 */
export const queueActionSchema = z.enum(['pause', 'resume', 'clean'], {
  message: 'Action de queue invalide',
});

/**
 * Type inféré du schéma d'action de queue
 */
export type QueueActionInput = z.infer<typeof queueActionSchema>;

/**
 * Schéma pour la gestion de queue
 */
export const queueManagementSchema = z.object({
  queueName: queueNameSchema,
  action: queueActionSchema,
});

/**
 * Type inféré du schéma de gestion de queue
 */
export type QueueManagementInput = z.infer<typeof queueManagementSchema>;
