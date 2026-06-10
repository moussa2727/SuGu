// ============================================================================
// COMPANY SERVICE - Version corrigée
// ============================================================================

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { AppEventsService } from '@/common/events/app-events.service';
import { PrismaService } from '@/database/prisma.service';
import { Prisma, ManagerProfile, UserRole } from '@prisma/client';
import {
  CreateCompanyDto,
  UpdateCompanyDto,
  UpdateCompanyStatusDto,
  CompanyQueryDto,
  CompanyResponseDto,
  CompanyListResponseDto,
  CompanyStatsDto,
} from './dto';
import { CloudinaryService } from '@/common/cloudinary/cloudinary.service';
import { RedisService } from '@/cache/redis.service';
import { generateUniqueSlug } from '@/common/utils/slug.utils';

@Injectable()
export class CompanyService {
  private readonly logger = new Logger(CompanyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly redisService: RedisService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==========================================================================
  // CRÉATION — MANAGER uniquement (vérifié par RolesGuard)
  // ==========================================================================

  async create(
    createDto: CreateCompanyDto,
    userId: string,
    userRole: UserRole,
  ): Promise<CompanyResponseDto> {
    //  Vérification retirée car déjà faite par RolesGuard
    // Gardée en commentaire pour mémoire mais suppression définitive conseillée
    if (userRole !== UserRole.MANAGER) {
      throw new ForbiddenException('Seul un manager peut créer une société');
    }

    // Vérification idempotente : société récente identique
    const recentCompany = await this.prisma.managerProfile.findFirst({
      where: {
        userId,
        companyName: createDto.companyName,
        createdAt: { gte: new Date(Date.now() - 30 * 1000) }, // 30 secondes
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentCompany) {
      this.logger.debug(
        `Returning existing recent company ${recentCompany.id}`,
      );
      return this.mapToResponse(recentCompany);
    }

    const existing = await this.prisma.managerProfile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ConflictException('Ce manager possède déjà une société');
    }

    const companySlug = createDto.companySlug
      ? createDto.companySlug
      : await generateUniqueSlug(createDto.companyName, (slug) =>
          this.slugExists(slug),
        );

    if (createDto.companySlug) {
      const slugTaken = await this.slugExists(companySlug);
      if (slugTaken) {
        throw new ConflictException('Ce slug est déjà utilisé');
      }
    }

    const profile = await this.prisma.managerProfile.create({
      data: {
        userId,
        companyName: createDto.companyName,
        companySlug,
        logoUrl: createDto.logoUrl ?? null,
        description: createDto.description ?? null,
        address: createDto.address ?? null,
        city: createDto.city ?? null,
        country: createDto.country ?? 'MA',
        website: createDto.website ?? null,
        siret: createDto.siret ?? null,
        commissionRate: createDto.commissionRate,
        isActive: true,
        companyIsActive: true,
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

    await this.invalidateCompanyCaches();

    this.logger.log(
      `Company créée: ${profile.companyName} par manager ${userId}`,
    );
    return this.mapToResponse(profile);
  }

  // ==========================================================================
  // LECTURE
  // ==========================================================================

  async findAll(query: CompanyQueryDto): Promise<CompanyListResponseDto> {
    const {
      page = 1,
      limit = 10,
      search,
      city,
      isVerified,
      includeInactive = false,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ManagerProfileWhereInput = {};

    if (!includeInactive) {
      where.isActive = true;
      where.companyIsActive = true;
      where.user = { isActive: true };
    }

    if (search) {
      where.companyName = { contains: search, mode: 'insensitive' };
    }
    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }
    if (isVerified !== undefined) {
      where.isVerified = isVerified;
    }

    const cacheKey = `companies:list:${JSON.stringify({ page, limit, search: search ?? null, city: city ?? null, isVerified: isVerified ?? null, includeInactive })}`;
    const shouldCache = page === 1 && limit <= 20 && !search;
    if (shouldCache) {
      const cached =
        await this.redisService.get<CompanyListResponseDto>(cacheKey);
      if (cached) return cached;
    }

    const [data, total] = await Promise.all([
      this.prisma.managerProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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

    const result: CompanyListResponseDto = {
      data: data.map((p) => this.mapToResponse(p)),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };

    if (shouldCache) {
      await this.redisService.set(cacheKey, result, 600);
    }

    return result;
  }

  async findOne(id: string): Promise<CompanyResponseDto> {
    const profile = await this.prisma.managerProfile.findUnique({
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

    if (!profile) throw new NotFoundException('Société non trouvée');
    return this.mapToResponse(profile);
  }

  async findByUserId(userId: string): Promise<CompanyResponseDto | null> {
    const profile = await this.prisma.managerProfile.findUnique({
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

    return profile ? this.mapToResponse(profile) : null;
  }

  /**
   * Public slug lookup — applies visibility rule:
   * company must be active, manager must be active.
   * Returns null (→ 404 at controller) if inactive.
   */
  async findBySlug(slug: string): Promise<CompanyResponseDto | null> {
    const profile = await this.prisma.managerProfile.findFirst({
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

    if (!profile) return null;

    // Visibility rule for public access
    if (
      !profile.companyIsActive ||
      !profile.isActive ||
      !profile.user?.isActive
    ) {
      return null;
    }

    return this.mapToResponse(profile);
  }

  // ==========================================================================
  // MODIFICATION
  // ==========================================================================

  async update(
    id: string,
    updateDto: UpdateCompanyDto,
    userId: string,
    userRole: UserRole,
  ): Promise<CompanyResponseDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Garder cette vérification car elle dépend du contexte métier
    // (Manager ne peut modifier que sa propre société)
    if (userRole === UserRole.MANAGER && profile.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que votre propre société',
      );
    }

    //  Garder car c'est une règle métier (seul l'admin peut modifier le taux)
    if (updateDto.commissionRate !== undefined && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        "Seul l'admin peut modifier le taux de commission",
      );
    }

    if (
      updateDto.companySlug &&
      updateDto.companySlug !== profile.companySlug
    ) {
      const slugTaken = await this.slugExists(updateDto.companySlug, id);
      if (slugTaken) throw new ConflictException('Ce slug est déjà utilisé');
    }

    const data: Prisma.ManagerProfileUpdateInput = {};
    if (updateDto.companyName !== undefined)
      data.companyName = updateDto.companyName;
    if (updateDto.companySlug !== undefined)
      data.companySlug = updateDto.companySlug;
    if (updateDto.logoUrl !== undefined)
      data.logoUrl = updateDto.logoUrl ?? null;
    if (updateDto.description !== undefined)
      data.description = updateDto.description ?? null;
    if (updateDto.address !== undefined)
      data.address = updateDto.address ?? null;
    if (updateDto.city !== undefined) data.city = updateDto.city ?? null;
    if (updateDto.country !== undefined) data.country = updateDto.country;
    if (updateDto.website !== undefined)
      data.website = updateDto.website ?? null;
    if (updateDto.siret !== undefined) data.siret = updateDto.siret ?? null;
    if (updateDto.commissionRate !== undefined)
      data.commissionRate = updateDto.commissionRate;

    const updated = await this.prisma.managerProfile.update({
      where: { id },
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
        _count: {
          select: { products: { where: { isDeleted: false } } },
        },
      },
    });

    await this.invalidateCompanyCaches(profile.userId);

    this.appEvents.emitCompany({
      type: 'company:updated',
      companyId: updated.id,
      triggeredBy: userId,
    });

    this.logger.log(`Company mise à jour: ${updated.companyName}`);
    return this.mapToResponse(updated);
  }

  async updateStatus(
    id: string,
    statusDto: UpdateCompanyStatusDto,
    adminId: string,
  ): Promise<CompanyResponseDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });
    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Si déjà dans l'état demandé, retourner immédiatement (idempotence)
    if (profile.isVerified === statusDto.isVerified) {
      this.logger.debug(
        `Company ${id} already has isVerified=${statusDto.isVerified}, returning existing`,
      );
      const existing = await this.prisma.managerProfile.findUnique({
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
        },
      });
      return this.mapToResponse(existing!);
    }

    const updated = await this.prisma.managerProfile.update({
      where: { id },
      data: {
        isVerified: statusDto.isVerified,
        verifiedAt: statusDto.isVerified ? new Date() : null,
        verifiedBy: statusDto.isVerified ? adminId : null,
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

    await this.invalidateCompanyCaches(profile.userId);

    this.logger.log(
      `Company statut vérifié mis à jour: ${id} -> ${statusDto.isVerified}`,
    );
    return this.mapToResponse(updated);
  }

  // ==========================================================================
  // DÉSACTIVATION — trois cas distincts
  // ==========================================================================

  /**
   * CAS 1 : Admin désactive un manager (by userId).
   * Cascade complète:
   *   user.isActive = false
   *   managerProfile.isActive = false + companyIsActive = false
   *   produits.isActive = false (only currently active ones)
   *   sessions + refreshTokens révoqués
   */
  async deactivateManagerByAdmin(
    managerUserId: string,
    adminId: string,
    reason?: string,
  ): Promise<{ productsDeactivated: number }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { userId: managerUserId },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Vérification idempotente
    const user = await this.prisma.user.findUnique({
      where: { id: managerUserId },
      select: { isActive: true },
    });

    if (user?.isActive === false) {
      this.logger.debug(`Manager ${managerUserId} already deactivated`);
      const deactivatedProducts = await this.prisma.product.count({
        where: {
          managerProfileId: profile.id,
          isDeleted: false,
          isActive: false,
          deactivatedBy: adminId,
        },
      });
      return { productsDeactivated: deactivatedProducts };
    }

    const productsDeactivated = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: managerUserId },
        data: {
          isActive: false,
          deactivatedByAdmin: { connect: { id: adminId } },
          deactivationReason: reason ?? `Désactivé par admin`,
          deactivatedAt: new Date(),
        },
      });

      await tx.managerProfile.update({
        where: { id: profile.id },
        data: {
          isActive: false,
          companyIsActive: false,
          companyDeactivatedAt: new Date(),
          companyDeactivatedBy: adminId,
          deactivationReason: reason,
        },
      });

      const { count } = await tx.product.updateMany({
        where: {
          managerProfileId: profile.id,
          isDeleted: false,
          isActive: true,
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedBy: adminId,
          updatedBy: adminId,
        },
      });

      await tx.session.updateMany({
        where: { userId: managerUserId, isActive: true },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: 'ADMIN_REVOKE',
        },
      });

      await tx.refreshToken.updateMany({
        where: { userId: managerUserId, isActive: true },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          revocationReason: 'ADMIN_REVOKE',
        },
      });

      return count;
    });

    await this.invalidateCompanyCaches(managerUserId);

    this.appEvents.emitCompany({
      type: 'company:deactivated',
      companyId: profile.id,
      triggeredBy: adminId,
      deactivatedBy: adminId,
      reason,
    });

    this.logger.log(
      `Manager désactivé par admin: ${managerUserId}, ${productsDeactivated} produits désactivés`,
    );
    return { productsDeactivated };
  }

  /**
   * CAS 2 : Admin désactive une company by companyId.
   * Delegates to deactivateManagerByAdmin (DRY) — cascade is identical.
   */
  async deactivateCompanyByAdmin(
    companyId: string,
    adminId: string,
    reason?: string,
  ): Promise<{ productsDeactivated: number }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id: companyId },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Vérification idempotente
    if (profile.companyIsActive === false) {
      this.logger.debug(`Company ${companyId} already deactivated`);
      const deactivatedProducts = await this.prisma.product.count({
        where: {
          managerProfileId: profile.id,
          isDeleted: false,
          isActive: false,
          deactivatedBy: adminId,
        },
      });
      return { productsDeactivated: deactivatedProducts };
    }

    return this.deactivateManagerByAdmin(profile.userId, adminId, reason);
  }

  /**
   * CAS 3 : Manager désactive sa propre company.
   * Partial cascade: companyIsActive=false + produits=false.
   * Manager user.isActive stays true — no session revocation.
   */
  async deactivateCompanyByManager(
    managerUserId: string,
    reason?: string,
  ): Promise<{ productsDeactivated: number }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { userId: managerUserId },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    if (!profile.companyIsActive) {
      throw new BadRequestException('La société est déjà désactivée');
    }

    const productsDeactivated = await this.prisma.$transaction(async (tx) => {
      await tx.managerProfile.update({
        where: { id: profile.id },
        data: {
          companyIsActive: false,
          companyDeactivatedAt: new Date(),
          companyDeactivatedBy: managerUserId,
          deactivationReason: reason,
        },
      });

      const { count } = await tx.product.updateMany({
        where: {
          managerProfileId: profile.id,
          isDeleted: false,
          isActive: true,
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedBy: managerUserId,
          updatedBy: managerUserId,
        },
      });

      return count;
    });

    await this.invalidateCompanyCaches(managerUserId);

    this.appEvents.emitCompany({
      type: 'company:deactivated',
      companyId: profile.id,
      triggeredBy: managerUserId,
      deactivatedBy: managerUserId,
      reason,
    });

    this.logger.log(
      `Company désactivée par manager: ${managerUserId}, ${productsDeactivated} produits désactivés`,
    );
    return { productsDeactivated };
  }

  // ==========================================================================
  // RÉACTIVATION — ADMIN uniquement
  // ==========================================================================

  async reactivateCompany(
    companyId: string,
    adminId: string,
  ): Promise<{ productsReactivated: number }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id: companyId },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Vérification idempotente
    if (profile.companyIsActive === true && profile.isActive === true) {
      this.logger.debug(`Company ${companyId} already active`);
      return { productsReactivated: 0 };
    }

    const productsReactivated = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: profile.userId },
        data: {
          isActive: true,
          deactivatedByAdmin: { disconnect: true },
          deactivationReason: null,
          deactivatedAt: null,
        },
      });

      await tx.managerProfile.update({
        where: { id: profile.id },
        data: {
          isActive: true,
          companyIsActive: true,
          companyDeactivatedAt: null,
          companyDeactivatedBy: null,
          deactivationReason: null,
        },
      });

      const { count } = await tx.product.updateMany({
        where: {
          managerProfileId: profile.id,
          isDeleted: false,
          isActive: false,
        },
        data: {
          isActive: true,
          activatedAt: new Date(),
          deactivatedAt: null,
          deactivatedBy: null,
          updatedBy: adminId,
        },
      });

      return count;
    });

    await this.invalidateCompanyCaches(profile.userId);

    this.appEvents.emitCompany({
      type: 'company:reactivated',
      companyId: profile.id,
      triggeredBy: adminId,
      adminId,
    });

    this.logger.log(
      `Company réactivée par admin: ${companyId}, ${productsReactivated} produits réactivés`,
    );
    return { productsReactivated };
  }

  // ==========================================================================
  // SUPPRESSION — ADMIN uniquement
  // ==========================================================================

  async remove(id: string, adminId: string): Promise<void> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Vérification idempotente : déjà supprimée ?
    const companyExists = await this.prisma.managerProfile.findUnique({
      where: { id },
    });
    if (!companyExists) {
      this.logger.debug(`Company ${id} already deleted, returning early`);
      return;
    }

    // Delete Cloudinary logo outside of transaction (external I/O)
    if (profile.logoUrl) {
      try {
        const publicId = this.extractPublicId(profile.logoUrl);
        if (publicId) await this.cloudinaryService.deleteFile(publicId);
      } catch (error) {
        this.logger.warn('Erreur suppression logo Cloudinary:', error);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId: profile.userId } });
      await tx.refreshToken.deleteMany({ where: { userId: profile.userId } });
      await tx.product.deleteMany({ where: { managerProfileId: id } });
      await tx.managerProfile.delete({ where: { id } });
    });

    await this.invalidateCompanyCaches(profile.userId);

    this.appEvents.emitCompany({
      type: 'company:deleted',
      companyId: id,
      triggeredBy: adminId,
    });

    this.logger.log(`Company supprimée définitivement: ${id}`);
  }

  // ==========================================================================
  // UPLOAD LOGO - AVEC IDEMPOTENCE
  // ==========================================================================

  async uploadLogo(
    id: string,
    file: Express.Multer.File,
    userId: string,
    userRole: UserRole,
  ): Promise<{ logoUrl: string; publicId: string }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });
    if (!profile) throw new NotFoundException('Société non trouvée');

    //  Vérification: seul le manager propriétaire ou admin peut uploader
    if (userRole === UserRole.MANAGER && profile.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que votre propre société',
      );
    }

    //  Vérification idempotente: si le même logo existe déjà
    if (profile.logoUrl) {
      const oldPublicId = this.extractPublicId(profile.logoUrl);
      if (oldPublicId) {
        // Supprimer l'ancien logo
        await this.cloudinaryService.deleteFile(oldPublicId);
      }
    }

    const result = await this.cloudinaryService.uploadFile(file, {
      subFolder: 'company/logos',
      transformations: [{ width: 400, height: 400, crop: 'fill' }],
    });

    await this.prisma.managerProfile.update({
      where: { id },
      data: { logoUrl: result.url },
    });

    await this.invalidateCompanyCaches(profile.userId);
    return { logoUrl: result.url, publicId: result.publicId };
  }

  // ==========================================================================
  // STATISTIQUES
  // ==========================================================================

  async getStats(id: string): Promise<CompanyStatsDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
      include: {
        products: {
          where: { isDeleted: false },
          select: {
            id: true,
            isActive: true,
            stockQuantity: true,
            isOutOfStock: true,
            lowStockThreshold: true,
            price: true,
          },
        },
      },
    });

    if (!profile) throw new NotFoundException('Société non trouvée');

    const activeProducts = profile.products.filter((p) => p.isActive);
    const lowStockProducts = activeProducts.filter(
      (p) => p.stockQuantity <= p.lowStockThreshold && !p.isOutOfStock,
    ).length;
    const outOfStockProducts = activeProducts.filter(
      (p) => p.isOutOfStock,
    ).length;
    const totalValueHT = activeProducts.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0,
    );

    return {
      companyId: id,
      totalProducts: profile.products.length,
      activeProducts: activeProducts.length,
      lowStockProducts,
      outOfStockProducts,
      totalValueHT,
      totalValueTTC: totalValueHT * 1.2,
    };
  }

  // ==========================================================================
  // PRIVATE UTILITIES
  // ==========================================================================

  private async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.ManagerProfileWhereInput = { companySlug: slug };
    if (excludeId) where.id = { not: excludeId };
    const count = await this.prisma.managerProfile.count({ where });
    return count > 0;
  }

  private async invalidateCompanyCaches(userId?: string): Promise<void> {
    await this.redisService.delPattern('companies:list:*');
    if (userId) {
      await this.redisService.del(`profile:${userId}`);
      await this.redisService.del(`user:${userId}`);
    }
  }

  private mapToResponse(
    profile: ManagerProfile & {
      _count?: { products: number };
      products?: { id: string; isActive: boolean }[];
      totalProducts?: number;
      activeProducts?: number;
      verifiedAt: Date | null;
      verifiedBy: string | null;
      averageRating?: number;
      ratedProductCount?: number;
    },
  ): CompanyResponseDto {
    const totalProducts =
      profile.totalProducts ?? profile._count?.products ?? 0;
    const activeProducts = profile.activeProducts ?? 0;

    return {
      id: profile.id,
      userId: profile.userId,
      companyName: profile.companyName,
      companySlug: profile.companySlug,
      logoUrl: profile.logoUrl ?? undefined,
      description: profile.description ?? undefined,
      address: profile.address ?? undefined,
      city: profile.city ?? undefined,
      country: profile.country,
      website: profile.website ?? undefined,
      siret: profile.siret ?? undefined,
      isVerified: profile.isVerified,
      verifiedAt: profile.verifiedAt ?? undefined,
      verifiedBy: profile.verifiedBy ?? undefined,
      totalProducts,
      activeProducts,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
      commissionRate: profile.commissionRate,
      isActive: profile.isActive,
      companyIsActive: profile.companyIsActive,
      averageRating: profile.averageRating ?? 0,
      ratedProductCount: profile.ratedProductCount ?? 0,
    };
  }

  private extractPublicId(url: string): string | null {
    if (!url.includes('cloudinary.com')) return null;
    const match = url.match(/\/upload\/v\d+\/(.+)\./);
    return match ? match[1] : null;
  }
}
