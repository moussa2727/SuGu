import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Prisma, ManagerProfile } from '@prisma/client';
import { CreateCompanyDto } from './dto/create-company.dto';
import {
  UpdateCompanyDto,
  UpdateCompanyStatusDto,
} from './dto/update-company.dto';
import { CompanyQueryDto } from './dto/company-query.dto';
import {
  CompanyResponseDto,
  CompanyListResponseDto,
  CompanyStatsDto,
} from './dto/company-response.dto';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { UserRole } from '@prisma/client';
import { RedisService } from '../cache/redis.service';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class CompanyService {
  private readonly logger = new Logger(CompanyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
  ) {}

  /**
   * Créer une société (ManagerProfile)
   * - Un MANAGER crée son propre profil
   * - ADMIN peut créer pour un manager
   */
  async create(
    createDto: CreateCompanyDto,
    userId: string,
  ): Promise<CompanyResponseDto> {
    // Vérifier le cache pour les profils existants
    const profileCacheKey = `profile:${userId}`;
    let existing = await this.redisService.get(profileCacheKey);

    if (!existing) {
      existing = await this.prisma.managerProfile.findUnique({
        where: { userId },
      });
      if (existing) {
        // Mettre en cache pour 15 minutes
        await this.redisService.set(profileCacheKey, existing, 900);
      }
    }

    if (existing) {
      throw new ConflictException('Ce manager possède déjà un profil société');
    }

    // Générer le slug si non fourni
    let companySlug = createDto.companySlug;
    if (!companySlug) {
      companySlug = this.generateSlug(createDto.companyName);
    }

    // Vérifier l'unicité du slug depuis cache
    const slugCacheKey = `slug:${companySlug}`;
    let slugExists = await this.redisService.get(slugCacheKey);

    if (!slugExists) {
      slugExists = await this.prisma.managerProfile.findUnique({
        where: { companySlug },
      });
      if (slugExists) {
        // Mettre en cache pour 1 heure
        await this.redisService.set(slugCacheKey, slugExists, 3600);
      }
    }

    if (slugExists) {
      throw new ConflictException('Ce slug est déjà utilisé');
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
        country: createDto.country ?? undefined,
        website: createDto.website ?? null,
        siret: createDto.siret ?? null,
      },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
      },
    });

    this.logger.log(`Société créée: ${profile.companyName}`);

    // Invalider le cache de la liste des sociétés
    await this.redisService.delPattern('companies:list:*');
    this.logger.log('Company list cache invalidated after create');

    return this.mapToResponse(profile);
  }

  /**
   * Liste des sociétés (ManagerProfiles) avec cache
   */
  async findAll(query: CompanyQueryDto): Promise<CompanyListResponseDto> {
    const { page = 1, limit = 10, search, city, isVerified } = query;
    const skip = (page - 1) * limit;

    // Cache pour les requêtes simples (désactivé pour éviter l'incohérence)
    // Le cache est invalidé dans create(), update(), updateStatus() et remove()
    const cacheKey = `companies:list:${JSON.stringify({ city, isVerified })}`;
    if (page === 1 && limit <= 20 && !search) {
      const cached =
        await this.redisService.get<CompanyListResponseDto>(cacheKey);
      if (cached) {
        this.logger.log(`Company list served from cache`);
        return cached;
      }
    }

    const where: Prisma.ManagerProfileWhereInput = {};

    if (search) {
      where.companyName = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (city) {
      where.city = {
        contains: city,
        mode: 'insensitive',
      };
    }

    if (isVerified !== undefined) {
      where.isVerified = isVerified;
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
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
            },
          },
          products: {
            select: {
              id: true,
              isActive: true,
            },
          },
        },
      }),
      this.prisma.managerProfile.count({ where }),
    ]);

    return {
      data: data.map((profile) => this.mapToResponse(profile)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Trouver une société par ID
   */
  async findOne(id: string): Promise<CompanyResponseDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        products: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    return this.mapToResponse(profile);
  }

  /**
   * Trouver une société par userId
   */
  async findByUserId(userId: string): Promise<CompanyResponseDto | null> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        products: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    return profile ? this.mapToResponse(profile) : null;
  }

  /**
   * Mettre à jour une société
   */
  async update(
    id: string,
    updateDto: UpdateCompanyDto,
    userId: string,
    userRole: UserRole,
  ): Promise<CompanyResponseDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true } },
      },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER && profile.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que votre propre société',
      );
    }

    // Vérifier l'unicité du slug si modifié
    if (
      updateDto.companySlug &&
      updateDto.companySlug !== profile.companySlug
    ) {
      const slugExists = await this.prisma.managerProfile.findUnique({
        where: { companySlug: updateDto.companySlug },
      });
      if (slugExists) {
        throw new ConflictException('Ce slug est déjà utilisé');
      }
    }

    // Construire data uniquement avec les champs définis (respect Prisma UpdateInput)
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

    const updated = await this.prisma.managerProfile.update({
      where: { id },
      data,
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        products: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    this.logger.log(`Société mise à jour: ${updated.companyName}`);

    // Invalider le cache de la liste des sociétés et du profile
    await this.redisService.delPattern('companies:list:*');
    await this.redisService.delPattern(`profile:*`);
    await this.redisService.delPattern(`slug:*`);
    this.logger.log('Company caches invalidated after update');

    return this.mapToResponse(updated);
  }

  /**
   * Mettre à jour le statut vérifié (ADMIN uniquement)
   */
  async updateStatus(
    id: string,
    statusDto: UpdateCompanyStatusDto,
    adminId: string,
  ): Promise<CompanyResponseDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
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
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        products: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    this.logger.log(
      `Statut société mis à jour: ${updated.companyName} -> ${updated.isVerified}`,
    );

    // Invalider le cache de la liste des sociétés
    await this.redisService.delPattern('companies:list:*');
    await this.redisService.delPattern(`profile:*`);
    await this.redisService.delPattern(`slug:*`);
    this.logger.log('Company caches invalidated after status update');

    return this.mapToResponse(updated);
  }

  /**
   * Supprimer une société (suppression définitive)
   * - Supprime aussi le ManagerProfile et ses produits en cascade (Prisma onDelete: Cascade)
   */
  async remove(id: string, userId: string, userRole: UserRole): Promise<void> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    // Seul l'admin ou le propriétaire peut supprimer
    if (userRole === UserRole.MANAGER && profile.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez supprimer que votre propre société',
      );
    }

    // Supprimer le logo Cloudinary si existe
    if (profile.logoUrl) {
      try {
        // Extraire le public_id de l'URL Cloudinary si applicable
        const publicId = this.extractPublicId(profile.logoUrl);
        if (publicId) {
          await this.cloudinaryService.deleteFile(publicId);
        }
      } catch (error) {
        this.logger.warn('Erreur suppression logo:', error);
      }
    }

    await this.prisma.managerProfile.delete({
      where: { id },
    });

    this.logger.log(`Société supprimée: ${id}`);
  }

  /**
   * Upload un logo pour la société
   */
  async uploadLogo(
    id: string,
    file: Express.Multer.File,
    userId: string,
    userRole: UserRole,
  ): Promise<{ logoUrl: string; publicId: string }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER && profile.userId !== userId) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que votre propre société',
      );
    }

    // Supprimer l'ancien logo si existe
    if (profile.logoUrl) {
      const oldPublicId = this.extractPublicId(profile.logoUrl);
      if (oldPublicId) {
        await this.cloudinaryService.deleteFile(oldPublicId);
      }
    }

    // Upload nouveau logo
    const result = await this.cloudinaryService.uploadFile(file, {
      folder: 'company-logos',
      transformations: [{ width: 400, height: 400, crop: 'fill' }],
    });

    // Mettre à jour le profile
    await this.prisma.managerProfile.update({
      where: { id },
      data: { logoUrl: result.url },
    });

    return { logoUrl: result.url, publicId: result.publicId };
  }

  /**
   * Obtenir les statistiques d'une société
   */
  async getStats(id: string): Promise<CompanyStatsDto> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { id },
      include: {
        products: {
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

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    const totalProducts = profile.totalProducts;
    const activeProducts = profile.activeProducts;
    const lowStockProducts = profile.products.filter(
      (p) => p.stockQuantity <= p.lowStockThreshold,
    ).length;
    const outOfStockProducts = profile.products.filter(
      (p) => p.isOutOfStock,
    ).length;
    const totalValueHT = profile.products.reduce(
      (sum, p) => sum + p.price * p.stockQuantity,
      0,
    );

    return {
      companyId: id,
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      totalValueHT,
      totalValueTTC: totalValueHT * 1.2,
    };
  }

  /**
   * Désactiver une société et tous ses produits (cascade)
   * Appelé quand un MANAGER est désactivé par un admin
   */
  async deactivateCompany(
    managerUserId: string,
    adminId: string,
  ): Promise<{ deactivatedAt: Date; productsDeactivated: number }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { userId: managerUserId },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    // Désactiver tous les produits
    const result = await this.prisma.product.updateMany({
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

    this.logger.log(
      `Société désactivée: ${profile.companyName}, ${result.count} produits désactivés`,
    );

    return {
      deactivatedAt: new Date(),
      productsDeactivated: result.count,
    };
  }

  /**
   * Réactiver une société et tous ses produits (levée de suspension)
   */
  async reactivateCompany(
    managerUserId: string,
    adminId: string,
  ): Promise<{ reactivatedAt: Date; productsReactivated: number }> {
    const profile = await this.prisma.managerProfile.findUnique({
      where: { userId: managerUserId },
    });

    if (!profile) {
      throw new NotFoundException('Société non trouvée');
    }

    // Réactiver tous les produits désactivés par l'admin
    const result = await this.prisma.product.updateMany({
      where: {
        managerProfileId: profile.id,
        isDeleted: false,
        isActive: false,
        deactivatedBy: adminId,
      },
      data: {
        isActive: true,
        activatedAt: new Date(),
        deactivatedAt: null,
        deactivatedBy: null,
        updatedBy: adminId,
      },
    });

    this.logger.log(
      `Société réactivée: ${profile.companyName}, ${result.count} produits réactivés`,
    );

    return {
      reactivatedAt: new Date(),
      productsReactivated: result.count,
    };
  }

  /**
   * Mapper ManagerProfile vers CompanyResponseDto
   */
  private mapToResponse(
    profile: ManagerProfile & {
      products?: { id: string; isActive: boolean }[];
    },
  ): CompanyResponseDto {
    const products = profile.products || [];
    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.isActive).length;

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
    };
  }

  /**
   * Générer un slug à partir du nom
   */
  private generateSlug(name: string): string {
    return (
      name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Date.now()
    );
  }

  /**
   * Extraire le public_id d'une URL Cloudinary
   */
  private extractPublicId(url: string): string | null {
    if (!url.includes('cloudinary.com')) return null;
    const match = url.match(/\/upload\/v\d+\/(.+)\./);
    return match ? match[1] : null;
  }
}
