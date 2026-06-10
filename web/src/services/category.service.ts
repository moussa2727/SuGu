// services/category.service.ts (Corrigé)
// ============================================================================
import { apiClient } from "@/src/lib/api-client";
import type {
  Category,
  CreateCategoryData,
  UpdateCategoryData,
  ReorderCategoryData,
} from "@/src/types/category";

class CategoryService {
  private static instance: CategoryService;

  static getInstance(): CategoryService {
    if (!CategoryService.instance) {
      CategoryService.instance = new CategoryService();
    }
    return CategoryService.instance;
  }

  // ==================== PUBLIC ROUTES ====================
  // GET /categories
  async getAllCategories(): Promise<Category[]> {
    return apiClient.get<Category[]>("/categories");
  }

  // GET /categories/tree
  async getCategoryTree(): Promise<Category[]> {
    return apiClient.get<Category[]>("/categories/tree");
  }

  // GET /categories/slug/:slug
  async getCategoryBySlug(slug: string): Promise<Category> {
    return apiClient.get<Category>(`/categories/slug/${slug}`);
  }

  // GET /categories/:id/subtree
  async getCategorySubtree(id: string): Promise<Category> {
    return apiClient.get<Category>(`/categories/${id}/subtree`);
  }

  // GET /categories/:id
  async getCategoryById(id: string): Promise<Category> {
    return apiClient.get<Category>(`/categories/${id}`);
  }

  // ==================== MANAGER/ADMIN ROUTES ====================
  // GET /categories/all
  async getAllCategoriesForManager(): Promise<Category[]> {
    return apiClient.get<Category[]>("/categories/all");
  }

  // GET /categories/all/tree
  async getFullCategoryTree(): Promise<Category[]> {
    return apiClient.get<Category[]>("/categories/all/tree");
  }

  // ==================== ADMIN ROUTES ====================
  // POST /categories
  async createCategory(data: CreateCategoryData): Promise<Category> {
    return apiClient.post<Category>("/categories", data);
  }

  // PUT /categories/:id (aligné backend)
  async updateCategory(
    id: string,
    data: UpdateCategoryData,
  ): Promise<Category> {
    return apiClient.put<Category>(`/categories/${id}`, data);
  }

  // PUT /categories/:id/reorder
  async reorderCategory(id: string, sortOrder: number): Promise<void> {
    await apiClient.put(`/categories/${id}/reorder`, { sortOrder });
  }

  // POST /categories/reorder/bulk
  async reorderCategoriesBulk(orders: ReorderCategoryData[]): Promise<void> {
    await apiClient.post("/categories/reorder/bulk", { orders });
  }

  // DELETE /categories/:id
  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  }
}

export const categoryService = CategoryService.getInstance();
