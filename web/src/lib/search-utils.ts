// lib/search-utils.ts
interface ParsedSearchQuery {
  text: string;
  price?: number;
  reference?: string;
}

export function parseSearchQuery(query: string): ParsedSearchQuery {
  const trimmed = query.trim();
  const priceMatch = trimmed.match(/(\d+)\s*[€eE]?/);
  const referenceMatch = trimmed.match(/ref[:\s]*(\w+)/i);
  
  return {
    text: trimmed,
    price: priceMatch ? parseInt(priceMatch[1], 10) : undefined,
    reference: referenceMatch ? referenceMatch[1] : undefined,
  };
}