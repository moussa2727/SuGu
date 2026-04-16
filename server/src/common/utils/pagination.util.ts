// src/common/utils/pagination.util.ts
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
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

export class PaginationUtil {
  static getSkip(page: number = 1, limit: number = 10): number {
    return (Math.max(1, page) - 1) * Math.max(1, limit);
  }

  static getTake(limit: number = 10): number {
    return Math.min(Math.max(1, limit), 100);
  }

  static getOrderBy(
    sortBy?: string,
    sortOrder: 'asc' | 'desc' = 'desc',
  ): Record<string, 'asc' | 'desc'> {
    if (!sortBy) {
      return { createdAt: 'desc' };
    }
    return { [sortBy]: sortOrder };
  }

  static paginate<T>(
    data: T[],
    total: number,
    params: PaginationParams,
  ): PaginatedResult<T> {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(Math.max(1, params.limit || 10), 100);
    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  static buildWhereClause(
    filters: Record<string, unknown>,
    searchableFields: string[],
    searchTerm?: string,
  ): Record<string, unknown> {
    const where: Record<string, unknown> = {};

    // Filtres exacts
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        where[key] = value;
      }
    }

    // Recherche textuelle
    if (searchTerm && searchableFields.length > 0) {
      where.OR = searchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: 'insensitive' },
      }));
    }

    return where;
  }
}
