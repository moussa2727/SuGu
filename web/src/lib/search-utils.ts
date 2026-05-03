/**
 * Normalise une chaîne pour la recherche (supprime les accents, met en minuscule)
 * @param str - Chaîne à normaliser
 * @returns Chaîne normalisée
 */
export function normalizeForSearch(str: string): string {
  if (!str) return '';

  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // Supprime les accents
}

/**
 * Formate un prix pour la recherche (gère les formats français: "50€", "50,00", etc.)
 * @param value - Valeur numérique ou chaîne
 * @returns Tableau de variations pour la recherche
 */
export function formatPriceForSearch(
  value: number | string | undefined
): string[] {
  if (value === undefined) return [];

  const num =
    typeof value === 'string' ? parseFloat(value.replace(',', '.')) : value;
  if (isNaN(num)) return [];

  return [
    num.toString(),
    num.toFixed(2),
    num.toFixed(2).replace('.', ','),
    `${num}€`,
    `${num.toFixed(2)}€`,
    `${num.toFixed(2).replace('.', ',')}€`,
  ];
}

/**
 * Extrait les termes de recherche d'une requête utilisateur
 * @param query - Requête utilisateur
 * @returns Termes de recherche
 */
export function parseSearchQuery(query: string): {
  text: string;
  price?: number;
  reference?: string;
} {
  let text = query;
  let price: number | undefined;
  let reference: string | undefined;

  // Détection prix: "50€", "50 euros", "prix 50"
  const priceMatch = query.match(
    /(?:prix\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i
  );
  if (priceMatch) {
    price = parseFloat(priceMatch[1].replace(',', '.'));
    text = query.replace(priceMatch[0], '').trim();
  }

  // Détection référence: "ref ABC123", "réf: ABC"
  const refMatch = text.match(
    /(?:ref|réf|reference)\s*[:\-]?\s*([a-zA-Z0-9\-]+)/i
  );
  if (refMatch) {
    reference = refMatch[1];
    text = text.replace(refMatch[0], '').trim();
  }

  return { text, price, reference };
}

export default {
  normalizeForSearch,
  formatPriceForSearch,
  parseSearchQuery,
};
