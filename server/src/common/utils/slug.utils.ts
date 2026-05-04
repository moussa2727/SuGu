/**
 * Shared slug generation utility — single source of truth for both
 * company and product slug generation.
 *
 * Strategy:
 *   1. Try the clean slug derived from the name.
 *   2. If a conflict check function is provided and it reports a conflict,
 *      append a numeric counter (-2, -3, …) until unique.
 *   Never append Date.now() — counters produce readable, stable slugs.
 */

export function buildBaseSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function generateUniqueSlug(
  name: string,
  existsFn: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = buildBaseSlug(name);
  let candidate = base;
  let counter = 2;

  while (await existsFn(candidate)) {
    candidate = `${base}-${counter}`;
    counter++;
    if (counter > 9999) {
      throw new Error(`Unable to generate a unique slug for: ${name}`);
    }
  }

  return candidate;
}
