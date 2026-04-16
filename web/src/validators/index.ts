import { z } from "zod";

/**
 * Export centralisé de tous les validateurs
 */

// Authentification
export * from "./auth/register.validator";
export * from "./auth/login.validator";
export * from "./auth/password.validator";
export * from "./auth/admin.validator";

// Modules métier
export * from "./products";
export * from "./reviews/reviews.validator";
export * from "./orders/orders.validator";
export * from "./company";
export * from "./contacts";
export * from "./analytics/analytics.validator";
export * from "./payments/payments.validator";

/**
 * Types communs pour tous les validateurs
 */
export interface ValidationError {
  field: string;
  message: string;
  code?: string;
}

/**
 * Fonction utilitaire pour valider et formater les erreurs
 */
export function formatZodError(error: z.ZodError): ValidationError[] {
  return error.issues.map((err) => ({
    field: err.path.join("."),
    message: err.message,
    code: err.code,
  }));
}

/**
 * Fonction utilitaire pour valider un schéma Zod
 */
export async function validateSchema<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): Promise<
  { success: true; data: T } | { success: false; errors: ValidationError[] }
> {
  try {
    const result = await schema.parseAsync(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: formatZodError(error) };
    }
    return {
      success: false,
      errors: [{ field: "root", message: "Erreur de validation inconnue" }],
    };
  }
}
