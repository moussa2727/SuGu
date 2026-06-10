import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { AppEventsService } from '@/common/events/app-events.service';
import { CategoriesRepository } from './categories.repository';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
import { RedisService } from '@/cache/redis.service';
import { Category } from '@prisma/client';

interface CategoryWithRelations extends Category {
  parent?: Category | null;
  children?: Category[];
  _count?: { products: number };
}

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    private readonly categoriesRepository: CategoriesRepository,
    private readonly redisService: RedisService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==================== LECTURE PUBLIQUE (CLIENT) ====================

  async findAll(): Promise<CategoryWithRelations[]> {
    return this.categoriesRepository.findAll({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findOnePublic(id: string): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findById(id);
    if (!category || !category.isActive) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  async findBySlugPublic(slug: string): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findBySlug(slug);
    if (!category || !category.isActive) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  // ==================== LECTURE ADMIN / INTERNE ====================

  async findOneAdmin(id: string): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  async findAllForManager(): Promise<CategoryWithRelations[]> {
    return this.categoriesRepository.findAll({
      orderBy: { sortOrder: 'asc' },
    });
  }

  // ==================== CRUD ADMIN ====================

  async create(createDto: CreateCategoryDto): Promise<CategoryWithRelations> {
    //  VÉRIFICATION IDEMPOTENTE : vérifier si la catégorie existe déjà par slug
    if (createDto.slug) {
      const existing = await this.categoriesRepository.findBySlug(
        createDto.slug,
      );
      if (existing) {
        this.logger.debug(
          `Category with slug ${createDto.slug} already exists, returning existing`,
        );
        return existing;
      }
    }

    // Génération du slug
    if (createDto.slug) {
      const exists = await this.categoriesRepository.slugExists(createDto.slug);
      if (exists) {
        throw new ConflictException('Ce slug est déjà utilisé');
      }
    } else {
      createDto.slug = this.generateSlug(createDto.name);
      const exists = await this.categoriesRepository.slugExists(createDto.slug);
      if (exists) {
        createDto.slug = `${createDto.slug}-${Date.now()}`;
      }
    }

    if (createDto.parentId) {
      const parent = await this.categoriesRepository.findById(
        createDto.parentId,
      );
      if (!parent) {
        throw new NotFoundException('Catégorie parente non trouvée');
      }
    }

    const category = await this.categoriesRepository.create({
      name: createDto.name,
      slug: createDto.slug,
      isActive: createDto.isActive ?? true,
      sortOrder: createDto.sortOrder ?? 0,
      parent: createDto.parentId
        ? { connect: { id: createDto.parentId } }
        : undefined,
    });

    await this.invalidateTreeCache();

    if (category.isActive) {
      await this.updateProductsCategoryPath(category.id);
    }

    this.appEvents.emitCategories({
      type: 'category:created',
      category,
      triggeredBy: 'ADMIN',
    });

    return this.categoriesRepository.findById(
      category.id,
    ) as Promise<CategoryWithRelations>;
  }

  async update(
    id: string,
    updateDto: UpdateCategoryDto,
  ): Promise<CategoryWithRelations> {
    const category = await this.findOneAdmin(id);

    //  VÉRIFICATION IDEMPOTENTE : si rien n'a changé, retourner directement
    let hasChanges = false;
    if (updateDto.name !== undefined && updateDto.name !== category.name)
      hasChanges = true;
    if (updateDto.slug !== undefined && updateDto.slug !== category.slug)
      hasChanges = true;
    if (
      updateDto.isActive !== undefined &&
      updateDto.isActive !== category.isActive
    )
      hasChanges = true;
    if (
      updateDto.sortOrder !== undefined &&
      updateDto.sortOrder !== category.sortOrder
    )
      hasChanges = true;
    if (
      updateDto.parentId !== undefined &&
      updateDto.parentId !== category.parentId
    )
      hasChanges = true;

    if (!hasChanges) {
      this.logger.debug(
        `No changes detected for category ${id}, returning existing`,
      );
      return category;
    }

    if (updateDto.slug && updateDto.slug !== category.slug) {
      const exists = await this.categoriesRepository.slugExists(
        updateDto.slug,
        id,
      );
      if (exists) {
        throw new ConflictException('Ce slug est déjà utilisé');
      }
    }

    if (updateDto.parentId !== undefined) {
      if (updateDto.parentId === id) {
        throw new BadRequestException(
          'Une catégorie ne peut pas être son propre parent',
        );
      }

      if (updateDto.parentId) {
        const wouldCreateCycle =
          await this.categoriesRepository.wouldCreateCycle(
            id,
            updateDto.parentId,
          );
        if (wouldCreateCycle) {
          throw new BadRequestException(
            'Cette assignation créerait un cycle dans la hiérarchie',
          );
        }

        const parent = await this.categoriesRepository.findById(
          updateDto.parentId,
        );
        if (!parent) {
          throw new NotFoundException('Catégorie parente non trouvée');
        }
      }
    }

    const updated = await this.categoriesRepository.update(id, {
      name: updateDto.name,
      slug: updateDto.slug,
      isActive: updateDto.isActive,
      sortOrder: updateDto.sortOrder,
      parent:
        updateDto.parentId === null
          ? { disconnect: true }
          : updateDto.parentId
            ? { connect: { id: updateDto.parentId } }
            : undefined,
    });

    if (updateDto.isActive === false && category.isActive === true) {
      await this.categoriesRepository.deactivateWithDescendants(id);
    }

    if (updateDto.parentId !== undefined || updateDto.isActive !== undefined) {
      await this.updateHierarchyPaths(id);
    }

    await this.invalidateTreeCache();

    this.appEvents.emitCategories({
      type: 'category:updated',
      category: updated,
      triggeredBy: 'ADMIN',
    });

    return this.categoriesRepository.findById(
      updated.id,
    ) as Promise<CategoryWithRelations>;
  }

  async remove(id: string): Promise<void> {
    //  VÉRIFICATION IDEMPOTENTE : vérifier si la catégorie existe encore
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      this.logger.debug(`Category ${id} already deleted, returning early`);
      return;
    }

    const products = await this.categoriesRepository.getProducts(id);

    if (!category.parentId && products.length > 0) {
      throw new BadRequestException(
        'Impossible de supprimer une catégorie racine contenant des produits. ' +
          "Déplacez d'abord les produits vers une autre catégorie.",
      );
    }

    if (category.parentId && products.length > 0) {
      await this.categoriesRepository.moveProductsToCategory(
        id,
        category.parentId,
      );
    }

    const children = await this.categoriesRepository.getChildren(id);
    if (children.length > 0) {
      await this.categoriesRepository.moveChildrenToParent(
        id,
        category.parentId,
      );
    }

    await this.categoriesRepository.delete(id);
    await this.invalidateTreeCache();

    this.appEvents.emitCategories({
      type: 'category:deleted',
      categoryId: id,
      triggeredBy: 'ADMIN',
    });
  }

  // ==================== ARBORESCENCE ====================

  async getTree(): Promise<CategoryWithRelations[]> {
    const cacheKey = 'categories:tree:active';
    const cached =
      await this.redisService.get<CategoryWithRelations[]>(cacheKey);
    if (cached) return cached;

    const hasManualSortAtRoot =
      await this.categoriesRepository.hasManualSort(null);

    const tree = hasManualSortAtRoot
      ? await this.categoriesRepository.getCategoryTree(null, false)
      : await this.categoriesRepository.getCategoryTreeAutoSort(null, false);

    await this.redisService.set(cacheKey, tree, 300);
    return tree;
  }

  async getFullTree(): Promise<CategoryWithRelations[]> {
    const cacheKey = 'categories:tree:full';
    const cached =
      await this.redisService.get<CategoryWithRelations[]>(cacheKey);
    if (cached) return cached;

    const hasManualSortAtRoot =
      await this.categoriesRepository.hasManualSort(null);

    const tree = hasManualSortAtRoot
      ? await this.categoriesRepository.getCategoryTree(null, true)
      : await this.categoriesRepository.getCategoryTreeAutoSort(null, true);

    await this.redisService.set(cacheKey, tree, 3600);
    return tree;
  }

  async getSubtree(id: string): Promise<CategoryWithRelations> {
    const category = await this.findOnePublic(id);
    const children = await this.categoriesRepository.getCategoryTree(id, false);
    return { ...category, children };
  }

  // ==================== RÉORDONNANCEMENT ====================

  async reorder(orders: { id: string; sortOrder: number }[]): Promise<void> {
    if (!orders || orders.length === 0) return;

    //  VÉRIFICATION IDEMPOTENTE : vérifier si l'ordre est déjà appliqué
    let alreadyApplied = true;
    for (const order of orders) {
      const category = await this.categoriesRepository.findById(order.id);
      if (!category) {
        throw new NotFoundException(`Catégorie ${order.id} non trouvée`);
      }
      if (category.sortOrder !== order.sortOrder) {
        alreadyApplied = false;
      }
    }

    if (alreadyApplied) {
      this.logger.debug(`Reorder already applied, skipping`);
      return;
    }

    await this.categoriesRepository.reorderCategories(orders);
    await this.invalidateTreeCache();

    this.appEvents.emitCategories({
      type: 'tree:reordered',
      tree: await this.getFullTree(),
      triggeredBy: 'ADMIN',
    });
  }

  // ==================== CATEGORY PATH MANAGEMENT ====================

  async buildCategoryPath(categoryId: string): Promise<string> {
    return this.categoriesRepository.getCategoryPath(categoryId);
  }

  async updateProductsCategoryPath(categoryId: string): Promise<void> {
    const path = await this.buildCategoryPath(categoryId);
    await this.categoriesRepository.updateProductCategoryPaths(
      categoryId,
      path,
    );
  }

  async updateHierarchyPaths(categoryId: string): Promise<void> {
    await this.updateProductsCategoryPath(categoryId);

    const descendants =
      await this.categoriesRepository.getAllDescendants(categoryId);
    for (const descendantId of descendants) {
      await this.updateProductsCategoryPath(descendantId);
    }
  }

  // ==================== VALIDATION POUR MANAGER ====================

  async validateCategoryForManager(
    categoryId: string,
  ): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findById(categoryId);
    if (!category) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  async validateCategoryForPublic(
    categoryId: string,
  ): Promise<CategoryWithRelations> {
    return this.findOnePublic(categoryId);
  }

  // ==================== UTILITAIRES PRIVÉS ====================

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private async invalidateTreeCache(): Promise<void> {
    await this.redisService.del('categories:tree:active');
    await this.redisService.del('categories:tree:full');
    await this.redisService.delPattern('categories:tree:*');
  }
}
