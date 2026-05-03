import { z } from 'zod';

/**
 * Schéma de validation pour les requêtes analytics
 * Basé sur les paramètres des endpoints backend
 */

// ============================================================================
// Sales Report Query
// ============================================================================

export const salesReportQuerySchema = z.object({
  days: z
    .number()
    .int()
    .min(1, 'Le nombre de jours doit être au minimum 1')
    .max(365, 'Le nombre de jours ne peut pas dépasser 365')
    .default(30)
    .optional(),
});

/**
 * Type inféré du schéma de requête de rapport de ventes
 */
export type SalesReportQueryInput = z.infer<typeof salesReportQuerySchema>;

// ============================================================================
// Top Products Query
// ============================================================================

export const topProductsQuerySchema = z.object({
  limit: z
    .number()
    .int()
    .min(1, 'La limite doit être au minimum 1')
    .max(100, 'La limite ne peut pas dépasser 100')
    .default(10)
    .optional(),
});

/**
 * Type inféré du schéma de requête de top produits
 */
export type TopProductsQueryInput = z.infer<typeof topProductsQuerySchema>;

// ============================================================================
// Manager Dashboard Query
// ============================================================================

export const managerDashboardQuerySchema = z
  .object({
    from: z.string().datetime('Date de début invalide').optional(),

    to: z.string().datetime('Date de fin invalide').optional(),
  })
  .refine(
    data => {
      if (data.from && data.to) {
        return new Date(data.from) <= new Date(data.to);
      }
      return true;
    },
    {
      message: 'La date de début doit être antérieure à la date de fin',
      path: ['from'],
    }
  );

export type ManagerDashboardQueryInput = z.infer<
  typeof managerDashboardQuerySchema
>;

// ============================================================================
// Export Manager Data
// ============================================================================

export const exportManagerDataSchema = z
  .object({
    managerId: z.string().uuid('ID du manager invalide'),

    format: z.enum(['PDF', 'CSV']),

    from: z.string().datetime('Date de début invalide').optional(),

    to: z.string().datetime('Date de fin invalide').optional(),
  })
  .refine(
    data => {
      if (data.from && data.to) {
        return new Date(data.from) <= new Date(data.to);
      }
      return true;
    },
    {
      message: 'La date de début doit être antérieure à la date de fin',
      path: ['from'],
    }
  );

export type ExportManagerDataInput = z.infer<typeof exportManagerDataSchema>;

// ============================================================================
// Create Analytics
// ============================================================================

/**
 * Schéma de validation pour la création d'analyses
 * Basé sur le CreateAnalyticsDto du backend
 */
export const createAnalyticsSchema = z.object({
  event: z
    .string()
    .min(1, "L'événement est requis")
    .max(100, "L'événement ne peut pas dépasser 100 caractères"),

  category: z
    .enum([
      'user',
      'product',
      'order',
      'payment',
      'system',
      'marketing',
      'engagement',
    ])
    .default('user'),

  action: z
    .string()
    .min(1, "L'action est requise")
    .max(100, "L'action ne peut pas dépasser 100 caractères"),

  userId: z.string().uuid("ID d'utilisateur invalide").optional(),
  sessionId: z
    .string()
    .min(1, "L'ID de session est requis")
    .max(255, "L'ID de session ne peut pas dépasser 255 caractères")
    .optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),
  value: z.number().optional(),

  currency: z
    .string()
    .length(3, 'La devise doit contenir exactement 3 caractères')
    .regex(/^[A-Z]{3}$/, 'La devise doit être en majuscules (ex: EUR, USD)')
    .optional(),

  timestamp: z.string().datetime('Timestamp invalide').optional(),
  userAgent: z
    .string()
    .max(500, 'Le user agent ne peut pas dépasser 500 caractères')
    .optional(),
  ipAddress: z
    .string()
    .regex(/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/, 'Adresse IP invalide')
    .optional(),
  referrer: z.string().url('URL de référence invalide').optional(),

  utmSource: z
    .string()
    .max(100, 'La source UTM ne peut pas dépasser 100 caractères')
    .optional(),
  utmMedium: z
    .string()
    .max(100, 'Le medium UTM ne peut pas dépasser 100 caractères')
    .optional(),
  utmCampaign: z
    .string()
    .max(100, 'La campagne UTM ne peut pas dépasser 100 caractères')
    .optional(),
});

/**
 * Type inféré du schéma de création d'analyse
 */
export type CreateAnalyticsInput = z.infer<typeof createAnalyticsSchema>;

// ============================================================================
// Update Analytics
// ============================================================================

/**
 * Schéma pour la mise à jour d'analyses
 * Basé sur le UpdateAnalyticsDto du backend
 */
export const updateAnalyticsSchema = z.object({
  event: z
    .string()
    .min(1, "L'événement est requis")
    .max(100, "L'événement ne peut pas dépasser 100 caractères")
    .optional(),

  category: z
    .enum([
      'user',
      'product',
      'order',
      'payment',
      'system',
      'marketing',
      'engagement',
    ])
    .optional(),

  action: z
    .string()
    .min(1, "L'action est requise")
    .max(100, "L'action ne peut pas dépasser 100 caractères")
    .optional(),

  metadata: z.record(z.string(), z.unknown()).optional(),
  value: z.number().optional(),

  currency: z
    .string()
    .length(3, 'La devise doit contenir exactement 3 caractères')
    .regex(/^[A-Z]{3}$/, 'La devise doit être en majuscules (ex: EUR, USD)')
    .optional(),
});

/**
 * Type inféré du schéma de mise à jour d'analyse
 */
export type UpdateAnalyticsInput = z.infer<typeof updateAnalyticsSchema>;

// ============================================================================
// Analytics Query
// ============================================================================

/**
 * Schéma pour la recherche et filtrage d'analyses
 */
export const analyticsQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(50).optional(),
  event: z.string().min(1).optional(),
  category: z
    .enum([
      'user',
      'product',
      'order',
      'payment',
      'system',
      'marketing',
      'engagement',
    ])
    .optional(),
  action: z.string().min(1).optional(),
  userId: z.string().uuid("ID d'utilisateur invalide").optional(),
  sessionId: z.string().min(1).optional(),
  dateFrom: z.string().datetime('Date de début invalide').optional(),
  dateTo: z.string().datetime('Date de fin invalide').optional(),
  hasValue: z.coerce.boolean().optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  utmSource: z.string().min(1).optional(),
  utmMedium: z.string().min(1).optional(),
  utmCampaign: z.string().min(1).optional(),
  sortBy: z
    .enum(['timestamp', 'event', 'value', 'category'])
    .default('timestamp'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

/**
 * Type inféré du schéma de requête d'analyse
 */
export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;

// ============================================================================
// Analytics Dashboard
// ============================================================================

/**
 * Schéma pour le dashboard d'analyses
 */
export const analyticsDashboardSchema = z.object({
  period: z
    .enum(['hour', 'day', 'week', 'month', 'quarter', 'year'])
    .default('day'),
  dateFrom: z.string().datetime('Date de début invalide').optional(),
  dateTo: z.string().datetime('Date de fin invalide').optional(),
  compareWith: z
    .enum(['previous_period', 'same_period_last_year', 'none'])
    .default('previous_period'),

  metrics: z
    .array(
      z.enum([
        'page_views',
        'unique_visitors',
        'bounce_rate',
        'avg_session_duration',
        'conversion_rate',
        'revenue',
        'orders',
        'events',
      ])
    )
    .default(['page_views', 'unique_visitors', 'conversion_rate']),

  filters: z
    .object({
      utmSource: z.array(z.string()).optional(),
      utmMedium: z.array(z.string()).optional(),
      utmCampaign: z.array(z.string()).optional(),
      events: z.array(z.string()).optional(),
      categories: z
        .array(
          z.enum([
            'user',
            'product',
            'order',
            'payment',
            'system',
            'marketing',
            'engagement',
          ])
        )
        .optional(),
    })
    .optional(),
});

/**
 * Type inféré du schéma de dashboard d'analyses
 */
export type AnalyticsDashboardInput = z.infer<typeof analyticsDashboardSchema>;

// ============================================================================
// Analytics Report
// ============================================================================

/**
 * Schéma pour le rapport d'analyses
 */
export const analyticsReportSchema = z.object({
  title: z
    .string()
    .min(3, 'Le titre doit contenir au moins 3 caractères')
    .max(200, 'Le titre ne peut pas dépasser 200 caractères'),

  description: z
    .string()
    .max(1000, 'La description ne peut pas dépasser 1000 caractères')
    .optional(),

  type: z
    .enum(['summary', 'detailed', 'comparison', 'funnel', 'cohort'])
    .default('summary'),
  period: z
    .enum(['hour', 'day', 'week', 'month', 'quarter', 'year'])
    .default('month'),

  dateFrom: z.string().datetime('Date de début invalide'),
  dateTo: z.string().datetime('Date de fin invalide'),

  compareWith: z
    .enum(['previous_period', 'same_period_last_year', 'none'])
    .default('previous_period'),
  format: z.enum(['json', 'csv', 'pdf']).default('json'),

  metrics: z
    .array(
      z.enum([
        'page_views',
        'unique_visitors',
        'bounce_rate',
        'avg_session_duration',
        'conversion_rate',
        'revenue',
        'orders',
        'events',
        'top_pages',
        'top_events',
        'traffic_sources',
        'devices',
        'locations',
      ])
    )
    .default(['page_views', 'unique_visitors', 'conversion_rate']),

  filters: z
    .object({
      utmSource: z.array(z.string()).optional(),
      utmMedium: z.array(z.string()).optional(),
      utmCampaign: z.array(z.string()).optional(),
      events: z.array(z.string()).optional(),
      categories: z
        .array(
          z.enum([
            'user',
            'product',
            'order',
            'payment',
            'system',
            'marketing',
            'engagement',
          ])
        )
        .optional(),
      devices: z.array(z.string()).optional(),
      locations: z.array(z.string()).optional(),
    })
    .optional(),

  emailRecipients: z.array(z.string().email()).optional(),
  includeCharts: z.boolean().default(true),

  customDimensions: z.record(z.string(), z.array(z.string())).optional(),
});

/**
 * Type inféré du schéma de rapport d'analyses
 */
export type AnalyticsReportInput = z.infer<typeof analyticsReportSchema>;
