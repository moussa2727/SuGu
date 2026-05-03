import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { Category, Prisma } from '@prisma/client';

interface CategoryNode extends Category {
  children?: CategoryNode[];
  _count?: { products: number };
}

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== CRUD BASIQUE ====================

  async create(data: Prisma.CategoryCreateInput): Promise<Category> {
    return this.prisma.category.create({ data });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.CategoryWhereInput;
    orderBy?: Prisma.CategoryOrderByWithRelationInput;
  }): Promise<Category[]> {
    return this.prisma.category.findMany({
      ...params,
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async findById(id: string): Promise<Category | null> {
    return this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async findBySlug(slug: string): Promise<Category | null> {
    return this.prisma.category.findUnique({
      where: { slug },
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async update(
    id: string,
    data: Prisma.CategoryUpdateInput,
  ): Promise<Category> {
    return this.prisma.category.update({
      where: { id },
      data,
      include: {
        parent: true,
        children: true,
      },
    });
  }

  async delete(id: string): Promise<Category> {
    return this.prisma.category.delete({
      where: { id },
    });
  }

  // ==================== ARBORESCENCE ====================

  /**
   * Arborescence récursive avec tri par sortOrder.
   * includeInactive=false → catégories actives uniquement (public).
   * includeInactive=true  → toutes catégories (admin/manager).
   */
  async getCategoryTree(
    parentId: string | null = null,
    includeInactive: boolean = false,
  ): Promise<CategoryNode[]> {
    const whereCondition = {
      parentId,
      ...(includeInactive ? {} : { isActive: true }),
    };

    const categories = await this.prisma.category.findMany({
      where: whereCondition,
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    const result: CategoryNode[] = [];
    for (const category of categories) {
      const node = category as CategoryNode;
      node.children = await this.getCategoryTree(category.id, includeInactive);
      result.push(node);
    }

    return result;
  }

  /**
   * Arborescence avec tri hybride :
   * - Si au moins une catégorie du niveau a un sortOrder → tri par sortOrder
   * - Sinon → tri par nombre de produits actifs décroissant
   * Conforme à la règle : "Dès qu'un ordre manuel est défini sur un niveau,
   * il prend le dessus sur le tri automatique pour tout ce niveau."
   */
  async getCategoryTreeAutoSort(
    parentId: string | null = null,
    includeInactive: boolean = false,
  ): Promise<CategoryNode[]> {
    const whereCondition = {
      parentId,
      ...(includeInactive ? {} : { isActive: true }),
    };

    const categories = await this.prisma.category.findMany({
      where: whereCondition,
      include: {
        _count: {
          select: { products: { where: { isActive: true, isDeleted: false } } },
        },
      },
    });

    categories.sort((a, b) => {
      if (a.sortOrder !== null && b.sortOrder !== null) {
        return a.sortOrder - b.sortOrder;
      }
      if (a.sortOrder !== null && b.sortOrder === null) return -1;
      if (a.sortOrder === null && b.sortOrder !== null) return 1;
      return (b._count?.products || 0) - (a._count?.products || 0);
    });

    const result: CategoryNode[] = [];
    for (const category of categories) {
      result.push({
        ...category,
        children: await this.getCategoryTreeAutoSort(
          category.id,
          includeInactive,
        ),
      });
    }

    return result;
  }

  // ==================== REQUÊTES SPÉCIALES ====================

  async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const where: Prisma.CategoryWhereInput = { slug };
    if (excludeId) {
      where.id = { not: excludeId };
    }
    const count = await this.prisma.category.count({ where });
    return count > 0;
  }

  async hasProducts(id: string): Promise<boolean> {
    const count = await this.prisma.product.count({
      where: { categoryId: id },
    });
    return count > 0;
  }

  async hasChildren(id: string): Promise<boolean> {
    const count = await this.prisma.category.count({
      where: { parentId: id },
    });
    return count > 0;
  }

  async getAllDescendants(id: string): Promise<string[]> {
    const descendants: string[] = [];
    const children = await this.prisma.category.findMany({
      where: { parentId: id },
      select: { id: true },
    });

    for (const child of children) {
      descendants.push(child.id);
      const childDescendants = await this.getAllDescendants(child.id);
      descendants.push(...childDescendants);
    }

    return descendants;
  }

  async wouldCreateCycle(
    categoryId: string,
    newParentId: string,
  ): Promise<boolean> {
    if (categoryId === newParentId) return true;
    const descendants = await this.getAllDescendants(categoryId);
    return descendants.includes(newParentId);
  }

  async updateSortOrder(id: string, sortOrder: number): Promise<Category> {
    return this.prisma.category.update({
      where: { id },
      data: { sortOrder },
    });
  }

  async reorderCategories(
    orders: { id: string; sortOrder: number }[],
  ): Promise<void> {
    await this.prisma.$transaction(
      orders.map((order) =>
        this.prisma.category.update({
          where: { id: order.id },
          data: { sortOrder: order.sortOrder },
        }),
      ),
    );
  }

  async deactivateWithDescendants(id: string): Promise<void> {
    const descendants = await this.getAllDescendants(id);
    const allIds = [id, ...descendants];

    await this.prisma.category.updateMany({
      where: { id: { in: allIds } },
      data: { isActive: false },
    });
  }

  async updateProductCategoryPaths(
    categoryId: string,
    path: string,
  ): Promise<void> {
    await this.prisma.product.updateMany({
      where: { categoryId },
      data: { categoryPath: path },
    });
  }

  async getProducts(categoryId: string): Promise<{ id: string }[]> {
    return this.prisma.product.findMany({
      where: { categoryId },
      select: { id: true },
    });
  }

  async moveProductsToCategory(
    fromCategoryId: string,
    toCategoryId: string,
  ): Promise<void> {
    await this.prisma.product.updateMany({
      where: { categoryId: fromCategoryId },
      data: { categoryId: toCategoryId },
    });
  }

  async getChildren(categoryId: string): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { parentId: categoryId },
    });
  }

  async moveChildrenToParent(
    deletedCategoryId: string,
    newParentId: string | null,
  ): Promise<void> {
    await this.prisma.category.updateMany({
      where: { parentId: deletedCategoryId },
      data: { parentId: newParentId },
    });
  }

  /**
   * Vérifie si des catégories d'un niveau ont un ordre manuel défini.
   * Dès qu'au moins une catégorie du niveau a un sortOrder, le tri manuel
   * prend le dessus sur le tri automatique pour tout ce niveau.
   */
  async hasManualSort(parentId: string | null = null): Promise<boolean> {
    const categories = await this.prisma.category.findMany({
      where: { parentId },
    });
    return categories.some((c) => c.sortOrder !== null);
  }

  async count(where?: Prisma.CategoryWhereInput): Promise<number> {
    return this.prisma.category.count({ where });
  }

  /**
   * Calcule le chemin hiérarchique dénormalisé d'une catégorie.
   * Exemple : "electronique/smartphones/iphone"
   *
   * Source unique de vérité pour la logique de construction du chemin —
   * le service délègue ici plutôt que de dupliquer la logique.
   */
  async getCategoryPath(categoryId: string): Promise<string> {
    const path: string[] = [];
    let currentId: string | null = categoryId;

    while (currentId) {
      const category: { slug: string; parentId: string | null } | null =
        await this.prisma.category.findUnique({
          where: { id: currentId },
          select: { slug: true, parentId: true },
        });
      if (!category) break;
      path.unshift(category.slug);
      currentId = category.parentId;
    }

    return path.join('/');
  }

  async getCategoryWithDepth(): Promise<
    { id: string; name: string; depth: number }[]
  > {
    const categories = await this.prisma.category.findMany({
      select: { id: true, name: true, parentId: true },
    });

    const depthMap = new Map<string, number>();

    const calculateDepth = (id: string): number => {
      if (depthMap.has(id)) return depthMap.get(id)!;

      const category = categories.find((c) => c.id === id);
      if (!category || !category.parentId) {
        depthMap.set(id, 0);
        return 0;
      }

      const depth = calculateDepth(category.parentId) + 1;
      depthMap.set(id, depth);
      return depth;
    };

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      depth: calculateDepth(cat.id),
    }));
  }

  async canMoveCategory(
    categoryId: string,
    newParentId: string | null,
    maxDepth: number = 10,
  ): Promise<boolean> {
    if (newParentId && (await this.wouldCreateCycle(categoryId, newParentId))) {
      return false;
    }

    if (newParentId) {
      const depthMap = await this.getCategoryWithDepth();
      const parentDepth =
        depthMap.find((d) => d.id === newParentId)?.depth || 0;
      if (parentDepth + 1 > maxDepth) {
        return false;
      }
    }

    return true;
  }

  async getPopularCategories(limit: number = 10): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true, isDeleted: false },
            },
          },
        },
      },
      orderBy: {
        products: {
          _count: 'desc',
        },
      },
      take: limit,
    });
  }
}
