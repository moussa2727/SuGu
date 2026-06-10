// ============================================================================
// ZOD VALIDATORS - ANALYTICS
// ============================================================================
// validators/analytics.validator.ts
import { z } from "zod";

export const analyticsQuerySchema = z.object({
  days: z.coerce.number().int().positive().max(365).optional().default(30),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  interval: z.enum(["day", "week", "month", "year"]).optional(),
  format: z.enum(["PDF", "CSV"]).optional().default("CSV"),
  managerId: z.string().uuid().optional(),
});

export const dashboardComparisonSchema = z.object({
  managerId: z.string().uuid(),
  interval: z.enum(["day", "week", "month", "year"]).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export type AnalyticsQueryData = z.infer<typeof analyticsQuerySchema>;
export type DashboardComparisonData = z.infer<typeof dashboardComparisonSchema>;
