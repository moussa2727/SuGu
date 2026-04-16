/**
 * Utilitaires de formatage monétaire
 * Correspondance avec les montants du backend
 */

const DEFAULT_CURRENCY = "XOF";
const DEFAULT_LOCALE = "fr-FR";

/**
 * Formate un montant en devise
 */
export function formatCurrency(
  amount: number | null | undefined,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  if (amount === null || amount === undefined) return "-";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formate un montant sans symbole de devise
 */
export function formatAmount(
  amount: number | null | undefined,
  decimals: number = 0,
): string {
  if (amount === null || amount === undefined) return "-";

  return new Intl.NumberFormat(DEFAULT_LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * Formate un montant compact (K, M, B)
 */
export function formatCompactNumber(
  amount: number | null | undefined,
  locale: string = DEFAULT_LOCALE,
): string {
  if (amount === null || amount === undefined) return "-";

  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

/**
 * Parse une chaîne de montant en nombre
 */
export function parseAmount(value: string): number {
  // Supprime les espaces et remplace la virgule par un point
  const cleaned = value.replace(/\s/g, "").replace(",", ".");
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Calcule le pourcentage
 */
export function calculatePercentage(
  value: number,
  total: number,
  decimals: number = 2,
): number {
  if (total === 0) return 0;
  const percentage = (value / total) * 100;
  return parseFloat(percentage.toFixed(decimals));
}

/**
 * Formate un pourcentage
 */
export function formatPercentage(
  value: number | null | undefined,
  decimals: number = 2,
  showSymbol: boolean = true,
): string {
  if (value === null || value === undefined) return "-";

  const formatted = value.toFixed(decimals);
  return showSymbol ? `${formatted}%` : formatted;
}

/**
 * Calcule la variation entre deux valeurs
 */
export function calculateVariation(
  current: number,
  previous: number,
): { value: number; percentage: number; isPositive: boolean } {
  const diff = current - previous;
  const percentage = previous !== 0 ? (diff / previous) * 100 : 0;

  return {
    value: diff,
    percentage: parseFloat(percentage.toFixed(2)),
    isPositive: diff >= 0,
  };
}

/**
 * Additionne plusieurs montants
 */
export function sumAmounts(amounts: (number | null | undefined)[]): number {
  return amounts.reduce<number>((sum, amount) => {
    if (
      amount === null ||
      amount === undefined ||
      sum === null ||
      sum === undefined
    )
      return sum || 0;
    return sum + amount;
  }, 0);
}

/**
 * Calcule la moyenne d'un tableau de montants
 */
export function averageAmounts(amounts: (number | null | undefined)[]): number {
  const validAmounts = amounts.filter(
    (a): a is number => a !== null && a !== undefined && !isNaN(a),
  );

  if (validAmounts.length === 0) return 0;
  return sumAmounts(validAmounts) / validAmounts.length;
}
