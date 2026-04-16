/**
 * Utilitaires de pagination
 * Correspondance avec PaginationUtil du backend
 */

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextCursor?: string;
    previousCursor?: string;
    isCursorBased?: boolean;
  };
}

/**
 * Calcule l'offset (skip) pour la pagination
 */
export function getSkip(page: number = 1, limit: number = 10): number {
  return (Math.max(1, page) - 1) * Math.max(1, limit);
}

/**
 * Limite le nombre d'éléments (take)
 */
export function getTake(limit: number = 10): number {
  return Math.min(Math.max(1, limit), 100);
}

/**
 * Crée un objet de tri
 */
export function getOrderBy(
  sortBy?: string,
  sortOrder: "asc" | "desc" = "desc",
): Record<string, "asc" | "desc"> {
  if (!sortBy) {
    return { createdAt: "desc" };
  }
  return { [sortBy]: sortOrder };
}

/**
 * Génère les paramètres de pagination pour URL
 */
export function buildQueryParams(params: PaginationParams): string {
  const query = new URLSearchParams();

  if (params.page) query.append("page", params.page.toString());
  if (params.limit) query.append("limit", params.limit.toString());
  if (params.sortBy) query.append("sortBy", params.sortBy);
  if (params.sortOrder) query.append("sortOrder", params.sortOrder);

  return query.toString();
}

/**
 * Calcule les informations de pagination
 */
export function calculatePagination(
  total: number,
  params: PaginationParams,
): {
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  skip: number;
  take: number;
} {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(Math.max(1, params.limit || 10), 100);
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    skip: getSkip(page, limit),
    take: getTake(limit),
  };
}

/**
 * Crée un tableau de numéros de page pour la navigation
 */
export function getPageNumbers(
  currentPage: number,
  totalPages: number,
  maxVisible: number = 5,
): (number | string)[] {
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | string)[] = [];
  const halfVisible = Math.floor(maxVisible / 2);

  let startPage = Math.max(1, currentPage - halfVisible);
  const endPage = Math.min(totalPages, startPage + maxVisible - 1);

  if (endPage - startPage < maxVisible - 1) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  // Première page
  if (startPage > 1) {
    pages.push(1);
    if (startPage > 2) pages.push("...");
  }

  // Pages du milieu
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  // Dernière page
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) pages.push("...");
    pages.push(totalPages);
  }

  return pages;
}

/**
 * Formate le range d'éléments affichés
 */
export function formatItemRange(
  page: number,
  limit: number,
  total: number,
): string {
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  return `${start}-${end} sur ${total}`;
}

/**
 * Détermine si on peut aller à la page suivante
 */
export function canGoNext(page: number, totalPages: number): boolean {
  return page < totalPages;
}

/**
 * Détermine si on peut aller à la page précédente
 */
export function canGoPrevious(page: number): boolean {
  return page > 1;
}

/**
 * Pagine un tableau localement
 */
export function paginateLocal<T>(
  items: T[],
  page: number = 1,
  limit: number = 10,
): { items: T[]; total: number; totalPages: number } {
  const total = items.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const paginatedItems = items.slice(startIndex, startIndex + limit);

  return {
    items: paginatedItems,
    total,
    totalPages,
  };
}
