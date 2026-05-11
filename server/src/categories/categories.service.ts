import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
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
  constructor(
    private readonly categoriesRepository: CategoriesRepository,
    private readonly redisService: RedisService,
    private readonly appEvents: AppEventsService,
  ) {}

  // ==================== LECTURE PUBLIQUE (CLIENT) ====================

  /**
   * PUBLIC — liste des catégories actives uniquement
   */
  async findAll(): Promise<CategoryWithRelations[]> {
    return this.categoriesRepository.findAll({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  /**
   * PUBLIC — catégorie active par ID.
   * Lève NotFoundException si inexistante OU inactive.
   */
  async findOnePublic(id: string): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findById(id);
    if (!category || !category.isActive) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  /**
   * PUBLIC — catégorie active par slug.
   * Lève NotFoundException si inexistante OU inactive.
   */
  async findBySlugPublic(slug: string): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findBySlug(slug);
    if (!category || !category.isActive) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  // ==================== LECTURE ADMIN / INTERNE ====================

  /**
   * ADMIN / usage interne — catégorie par ID sans filtre isActive.
   * L'admin doit pouvoir accéder à une catégorie inactive (pour la modifier,
   * la réordonner ou la supprimer).
   */
  async findOneAdmin(id: string): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  /**
   * MANAGER / ADMIN — toutes les catégories (actives + inactives)
   * Permet aux managers de sélectionner n'importe quelle catégorie
   * lors de l'association à un produit.
   */
  async findAllForManager(): Promise<CategoryWithRelations[]> {
    return this.categoriesRepository.findAll({
      orderBy: { sortOrder: 'asc' },
    });
  }

  // ==================== CRUD ADMIN ====================

  /**
   * ADMIN uniquement — créer une nouvelle catégorie.
   * - Génère un slug si absent
   * - Vérifie l'unicité du slug
   * - Vérifie l'existence du parent
   * - Invalide le cache
   * - Émet WebSocket
   */
  async create(createDto: CreateCategoryDto): Promise<CategoryWithRelations> {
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

    // Correction: utiliser triggeredBy au lieu de userId
    this.appEvents.emitCategories({
      type: 'category:created',
      category,
      triggeredBy: 'ADMIN',
    });

    return this.categoriesRepository.findById(
      category.id,
    ) as Promise<CategoryWithRelations>;
  }

  /**
   * ADMIN uniquement — mettre à jour une catégorie.
   * Utilise findOneAdmin (pas de filtre isActive) car l'admin doit pouvoir
   * modifier une catégorie inactive.
   * - Vérifie l'unicité du slug si modifié
   * - Vérifie l'absence de cycle si parent modifié
   * - Désactive en cascade les descendants si la catégorie est désactivée
   * - Invalide le cache
   * - Met à jour les categoryPath des produits
   * - Émet WebSocket
   */
  async update(
    id: string,
    updateDto: UpdateCategoryDto,
  ): Promise<CategoryWithRelations> {
    // findOneAdmin — l'admin peut modifier une catégorie inactive
    const category = await this.findOneAdmin(id);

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

    // Désactivation cascade des descendants si la catégorie passe inactive
    if (updateDto.isActive === false && category.isActive === true) {
      await this.categoriesRepository.deactivateWithDescendants(id);
    }

    // Mise à jour des categoryPath si hiérarchie ou statut modifié
    if (updateDto.parentId !== undefined || updateDto.isActive !== undefined) {
      await this.updateHierarchyPaths(id);
    }

    await this.invalidateTreeCache();

    // Correction: utiliser triggeredBy au lieu de userId
    this.appEvents.emitCategories({
      type: 'category:updated',
      category: updated,
      triggeredBy: 'ADMIN',
    });

    return this.categoriesRepository.findById(
      updated.id,
    ) as Promise<CategoryWithRelations>;
  }

  /**
   * ADMIN uniquement — suppression définitive d'une catégorie.
   * Règles :
   * - Catégorie racine (sans parent) + produits → BLOQUÉ
   * - Catégorie avec parent + produits → produits déplacés vers le parent
   * - Sous-catégories remontées au niveau du parent de la catégorie supprimée
   */
  async remove(id: string): Promise<void> {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException('Catégorie non trouvée');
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

    // Invalidation unique et complète — pas de doublon
    await this.invalidateTreeCache();

    // Correction: utiliser triggeredBy au lieu de userId
    this.appEvents.emitCategories({
      type: 'category:deleted',
      categoryId: id,
      triggeredBy: 'ADMIN',
    });
  }

  // ==================== ARBORESCENCE ====================

  /**
   * PUBLIC (CLIENT) — arbre des catégories actives.
   * Tri : manuel (sortOrder) si défini sur au moins une catégorie du niveau,
   * sinon automatique par nombre de produits actifs décroissant.
   * TTL cache : 300s (données publiques, invalidées à chaque mutation admin)
   */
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

    // TTL 300s — cache public invalidé à chaque mutation
    await this.redisService.set(cacheKey, tree, 300);
    return tree;
  }

  /**
   * MANAGER / ADMIN — arbre complet incluant les catégories inactives.
   * TTL cache : 3600s — données d'administration, moins critiques à rafraîchir
   */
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

  /**
   * PUBLIC (CLIENT) — sous-arbre d'une catégorie active.
   * Lève NotFoundException si la catégorie est inactive.
   */
  async getSubtree(id: string): Promise<CategoryWithRelations> {
    // findOnePublic : sous-arbre uniquement pour les catégories actives
    const category = await this.findOnePublic(id);

    const children = await this.categoriesRepository.getCategoryTree(id, false);
    return { ...category, children };
  }

  // ==================== RÉORDONNANCEMENT ====================

  /**
   * ADMIN uniquement — réordonner plusieurs catégories.
   * Dès qu'un ordre manuel est défini, il prend le dessus sur le tri automatique.
   */
  async reorder(orders: { id: string; sortOrder: number }[]): Promise<void> {
    if (!orders || orders.length === 0) return;

    for (const order of orders) {
      // findOneAdmin — l'admin peut réordonner une catégorie inactive
      const category = await this.categoriesRepository.findById(order.id);
      if (!category) {
        throw new NotFoundException(`Catégorie ${order.id} non trouvée`);
      }
    }

    await this.categoriesRepository.reorderCategories(orders);
    await this.invalidateTreeCache();

    // Correction: utiliser triggeredBy au lieu de userId
    this.appEvents.emitCategories({
      type: 'tree:reordered',
      tree: await this.getFullTree(),
      triggeredBy: 'ADMIN',
    });
  }

  // ==================== CATEGORY PATH MANAGEMENT ====================

  /**
   * Construit le chemin dénormalisé d'une catégorie.
   * Exemple : "electronique/smartphones/iphone"
   * Délègue au repository pour éviter la duplication de logique.
   */
  async buildCategoryPath(categoryId: string): Promise<string> {
    return this.categoriesRepository.getCategoryPath(categoryId);
  }

  /**
   * Met à jour le categoryPath des produits d'une catégorie donnée.
   */
  async updateProductsCategoryPath(categoryId: string): Promise<void> {
    const path = await this.buildCategoryPath(categoryId);
    await this.categoriesRepository.updateProductCategoryPaths(
      categoryId,
      path,
    );
  }

  /**
   * Met à jour récursivement le categoryPath de toute la hiérarchie
   * à partir d'une catégorie donnée (elle-même + tous ses descendants).
   */
  async updateHierarchyPaths(categoryId: string): Promise<void> {
    await this.updateProductsCategoryPath(categoryId);

    const descendants =
      await this.categoriesRepository.getAllDescendants(categoryId);
    for (const descendantId of descendants) {
      await this.updateProductsCategoryPath(descendantId);
    }
  }

  // ==================== VALIDATION POUR MANAGER ====================

  /**
   * Vérifie qu'une catégorie existe — pour l'association manager/produit.
   * Les managers peuvent utiliser des catégories actives ET inactives
   */
  async validateCategoryForManager(
    categoryId: string,
  ): Promise<CategoryWithRelations> {
    const category = await this.categoriesRepository.findById(categoryId);
    if (!category) {
      throw new NotFoundException('Catégorie non trouvée');
    }
    return category;
  }

  /**
   * Vérifie qu'une catégorie est active — pour les routes publiques CLIENT.
   */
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

  /**
   * Invalide l'ensemble du cache de l'arbre des catégories.
   * Appelée après toute mutation (create, update, delete, reorder).
   * Une seule méthode — pas de doublon.
   */
  private async invalidateTreeCache(): Promise<void> {
    await this.redisService.del('categories:tree:active');
    await this.redisService.del('categories:tree:full');
    await this.redisService.delPattern('categories:tree:*');
  }
}
