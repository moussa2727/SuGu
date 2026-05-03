// ============================================================================
// COMPANY REPOSITORY - Accès unique à la base de données pour les sociétés
// ============================================================================

import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { ManagerProfile, Prisma } from '@prisma/client';

// ============================================================================
// INTERFACES INTERNES
// ============================================================================

export interface ManagerProfileWithRelations extends ManagerProfile {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
  };
  products?: { id: string; isActive: boolean }[];
  _count?: { products: number };
}

// ============================================================================
// REPOSITORY PRINCIPAL
// ============================================================================

@Injectable()
export class CompanyRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================================================
  // SECTION 1: CRUD BASIQUE
  // ==========================================================================

  async create(
    data: Prisma.ManagerProfileCreateInput,
  ): Promise<ManagerProfile> {
    return this.prisma.managerProfile.create({
      data,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
    });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.ManagerProfileWhereInput;
    orderBy?: Prisma.ManagerProfileOrderByWithRelationInput;
    includeUser?: boolean;
    includeCounts?: boolean;
  }): Promise<ManagerProfileWithRelations[]> {
    const {
      skip,
      take,
      where,
      orderBy,
      includeUser = true,
      includeCounts = true,
    } = params;

    return this.prisma.managerProfile.findMany({
      skip,
      take,
      where: where || {},
      orderBy: orderBy || { createdAt: 'desc' },
      include: {
        user: includeUser
          ? {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                isActive: true,
              },
            }
          : false,
        _count: includeCounts
          ? {
              select: { products: { where: { isDeleted: false } } },
            }
          : false,
      },
    });
  }

  async findById(id: string): Promise<ManagerProfileWithRelations | null> {
    return this.prisma.managerProfile.findFirst({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        _count: {
          select: { products: { where: { isDeleted: false } } },
        },
      },
    });
  }

  async findBySlug(slug: string): Promise<ManagerProfileWithRelations | null> {
    return this.prisma.managerProfile.findFirst({
      where: { companySlug: slug },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        _count: {
          select: { products: { where: { isDeleted: false } } },
        },
      },
    });
  }

  async findByUserId(
    userId: string,
  ): Promise<ManagerProfileWithRelations | null> {
    return this.prisma.managerProfile.findFirst({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        _count: {
          select: { products: { where: { isDeleted: false } } },
        },
      },
    });
  }

  async update(
    id: string,
    data: Prisma.ManagerProfileUpdateInput,
  ): Promise<ManagerProfile> {
    return this.prisma.managerProfile.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
    });
  }

  async delete(id: string): Promise<ManagerProfile> {
    return this.prisma.managerProfile.delete({
      where: { id },
    });
  }

  // ==========================================================================
  // SECTION 2: REQUÊTES SPÉCIALES
  // ==========================================================================

  async search(params: {
    search?: string;
    city?: string;
    isVerified?: boolean;
    skip?: number;
    take?: number;
  }): Promise<{ data: ManagerProfileWithRelations[]; total: number }> {
    const { search, city, isVerified, skip = 0, take = 10 } = params;

    const where: Prisma.ManagerProfileWhereInput = {};

    if (search) {
      where.companyName = { contains: search, mode: 'insensitive' };
    }
    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }
    if (isVerified !== undefined) {
      where.isVerified = isVerified;
    }

    const [data, total] = await Promise.all([
      this.prisma.managerProfile.findMany({
        where,
        skip,
        take,
        orderBy: { companyName: 'asc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
            },
          },
          _count: {
            select: { products: { where: { isDeleted: false } } },
          },
        },
      }),
      this.prisma.managerProfile.count({ where }),
    ]);

    return { data, total };
  }

  async searchAutocomplete(
    query: string,
    limit: number = 10,
  ): Promise<
    {
      id: string;
      companyName: string;
      companySlug: string;
      logoUrl: string | null;
    }[]
  > {
    return this.prisma.managerProfile.findMany({
      where: {
        isVerified: true,
        companyName: { contains: query, mode: 'insensitive' },
      },
      take: limit,
      select: {
        id: true,
        companyName: true,
        companySlug: true,
        logoUrl: true,
      },
      orderBy: { companyName: 'asc' },
    });
  }

  async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.ManagerProfileWhereInput = { companySlug: slug };
    if (excludeId) {
      where.id = { not: excludeId };
    }
    const count = await this.prisma.managerProfile.count({ where });
    return count > 0;
  }

  async userHasCompany(userId: string): Promise<boolean> {
    const count = await this.prisma.managerProfile.count({
      where: { userId },
    });
    return count > 0;
  }
}
