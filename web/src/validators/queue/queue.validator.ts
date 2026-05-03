import {
  QueueName,
  JobStatus,
  JobType,
  JobPriority,
} from '@/src/types/queue.types';
import { z } from 'zod';

/**
 * Schéma de validation pour la création de jobs
 * Basé sur les interfaces backend - CORRESPONDANCE STRICTE
 */
export const createJobSchema = z.object({
  name: z
    .string('Le nom du job doit être une chaîne de caractères')
    .min(1, 'Le nom du job est requis')
    .max(100, 'Le nom du job ne peut pas dépasser 100 caractères'),

  queue: z.nativeEnum(QueueName, {
    message: "File d'attente invalide",
  }),

  type: z.nativeEnum(JobType, {
    message: 'Type de job invalide',
  }),

  data: z
    .record(z.string(), z.any())
    .refine(data => Object.keys(data).length > 0, {
      message: 'Les données du job ne peuvent pas être vides',
    }),

  opts: z
    .object({
      delay: z
        .number('Le délai doit être un nombre')
        .min(0, 'Le délai ne peut pas être négatif')
        .max(
          86400000,
          'Le délai ne peut pas dépasser 24 heures en millisecondes'
        )
        .optional(),

      priority: z.nativeEnum(JobPriority).optional(),

      attempts: z
        .number('Le nombre de tentatives doit être un entier')
        .min(1, 'Le nombre de tentatives doit être au moins 1')
        .max(10, 'Le nombre de tentatives ne peut pas dépasser 10')
        .optional(),

      removeOnComplete: z
        .number('removeOnComplete doit être un entier')
        .min(0, 'removeOnComplete ne peut pas être négatif')
        .max(1000, 'removeOnComplete ne peut pas dépasser 1000')
        .optional(),

      removeOnFail: z
        .number('removeOnFail doit être un entier')
        .min(0, 'removeOnFail ne peut pas être négatif')
        .max(1000, 'removeOnFail ne peut pas dépasser 1000')
        .optional(),
    })
    .optional(),
});

/**
 * Type inféré du schéma de création de job
 */
export type CreateJobInput = z.infer<typeof createJobSchema>;

/**
 * Schéma pour la mise à jour de jobs
 */
export const updateJobSchema = z.object({
  name: z
    .string('Le nom du job doit être une chaîne de caractères')
    .min(1, 'Le nom du job est requis')
    .max(100, 'Le nom du job ne peut pas dépasser 100 caractères')
    .optional(),

  data: z
    .record(z.string(), z.any())
    .refine(data => Object.keys(data).length > 0, {
      message: 'Les données du job ne peuvent pas être vides',
    })
    .optional(),

  priority: z.nativeEnum(JobPriority).optional(),

  delay: z
    .number('Le délai doit être un nombre')
    .min(0, 'Le délai ne peut pas être négatif')
    .max(86400000, 'Le délai ne peut pas dépasser 24 heures en millisecondes')
    .optional(),
});

/**
 * Type inféré du schéma de mise à jour de job
 */
export type UpdateJobInput = z.infer<typeof updateJobSchema>;

/**
 * Schéma pour la recherche de jobs
 * Basé sur JobQuery du backend - CORRESPONDANCE STRICTE
 */
export const jobQuerySchema = z.object({
  queue: z.nativeEnum(QueueName).optional(),

  status: z.nativeEnum(JobStatus).optional(),

  type: z.nativeEnum(JobType).optional(),

  priority: z.nativeEnum(JobPriority).optional(),

  page: z.coerce
    .number()
    .int('Le numéro de page doit être un entier')
    .min(1, 'Le numéro de page doit être au moins 1')
    .default(1)
    .optional(),

  limit: z.coerce
    .number()
    .int('La limite doit être un entier')
    .min(1, 'La limite doit être au moins 1')
    .max(100, 'La limite ne peut pas dépasser 100')
    .default(20)
    .optional(),

  sortBy: z
    .enum(['createdAt', 'updatedAt', 'processedOn', 'finishedOn'])
    .default('createdAt')
    .optional(),

  sortOrder: z.enum(['asc', 'desc']).default('desc').optional(),

  createdAfter: z
    .string('Date de début invalide')
    .datetime('Format de date invalide')
    .optional(),

  createdBefore: z
    .string('Date de fin invalide')
    .datetime('Format de date invalide')
    .optional(),

  search: z
    .string('Le terme de recherche doit être une chaîne de caractères')
    .min(1, 'Le terme de recherche doit contenir au moins 1 caractère')
    .max(100, 'Le terme de recherche ne peut pas dépasser 100 caractères')
    .optional(),
});

/**
 * Type inféré du schéma de recherche de jobs
 */
export type JobQueryInput = z.infer<typeof jobQuerySchema>;

/**
 * Schéma pour la gestion des queues
 */
export const queueManagementSchema = z.object({
  queue: z.nativeEnum(QueueName, {
    message: "File d'attente invalide",
  }),

  action: z.enum(['pause', 'resume', 'clean', 'drain'], {
    message: 'Action de gestion invalide',
  }),

  options: z
    .object({
      keepActive: z.boolean().optional(),
      count: z
        .number('Le nombre doit être un entier')
        .int('Le nombre doit être un entier')
        .min(1, 'Le nombre doit être au moins 1')
        .max(10000, 'Le nombre ne peut pas dépasser 10000')
        .optional(),
      grace: z
        .number('Le délai de grâce doit être un nombre')
        .min(0, 'Le délai de grâce ne peut pas être négatif')
        .max(60000, 'Le délai de grâce ne peut pas dépasser 60 secondes')
        .optional(),
    })
    .optional(),
});

/**
 * Type inféré du schéma de gestion des queues
 */
export type QueueManagementInput = z.infer<typeof queueManagementSchema>;

/**
 * Schéma pour les actions en lot sur les jobs
 */
export const bulkJobActionSchema = z.object({
  jobIds: z
    .array(z.string().uuid('ID de job invalide'))
    .min(1, 'Au moins un ID de job est requis')
    .max(100, 'Maximum 100 jobs par action'),

  action: z.enum(['retry', 'cancel', 'delete', 'promote'], {
    message: 'Action en lot invalide',
  }),
});

/**
 * Type inféré du schéma d'action en lot
 */
export type BulkJobActionInput = z.infer<typeof bulkJobActionSchema>;

/**
 * Schéma pour le nettoyage de queue
 */
export const queueCleanSchema = z.object({
  queue: z.nativeEnum(QueueName, {
    message: "File d'attente invalide",
  }),

  keepActive: z.boolean('Garder les jobs actifs').default(false).optional(),

  count: z
    .number('Le nombre doit être un entier')
    .int('Le nombre doit être un entier')
    .min(1, 'Le nombre doit être au moins 1')
    .max(10000, 'Le nombre ne peut pas dépasser 10000')
    .optional(),
});

/**
 * Type inféré du schéma de nettoyage de queue
 */
export type QueueCleanInput = z.infer<typeof queueCleanSchema>;
