// services/category.service.ts (Corrigé)
// ============================================================================

import { apiClient } from '@/lib/api-client';
import type {
  Category,
  CreateCategoryData,
  UpdateCategoryData,
  ReorderCategoryData,
} from '@/types/category';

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
    const response = await apiClient.get<Category[]>('/categories');
    return response.data;
  }

  // GET /categories/tree
  async getCategoryTree(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories/tree');
    return response.data;
  }

  // GET /categories/slug/:slug
  async getCategoryBySlug(slug: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/slug/${slug}`);
    return response.data;
  }

  // GET /categories/:id/subtree
  async getCategorySubtree(id: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/${id}/subtree`);
    return response.data;
  }

  // GET /categories/:id
  async getCategoryById(id: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/${id}`);
    return response.data;
  }

  // ==================== MANAGER/ADMIN ROUTES ====================
  // GET /categories/all
  async getAllCategoriesForManager(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories/all');
    return response.data;
  }

  // GET /categories/all/tree
  async getFullCategoryTree(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories/all/tree');
    return response.data;
  }

  // ==================== ADMIN ROUTES ====================
  // POST /categories
  async createCategory(data: CreateCategoryData): Promise<Category> {
    const response = await apiClient.post<Category>('/categories', data);
    return response.data;
  }

  // PUT /categories/:id
  async updateCategory(id: string, data: UpdateCategoryData): Promise<Category> {
    const response = await apiClient.put<Category>(`/categories/${id}`, data);
    return response.data;
  }

  // POST /categories/reorder/bulk
  async reorderCategories(orders: ReorderCategoryData[]): Promise<{ success: boolean }> {
    const response = await apiClient.post<{ success: boolean }>('/categories/reorder/bulk', { orders });
    return response.data;
  }

  // PUT /categories/:id/reorder
  async reorderCategory(id: string, sortOrder: number): Promise<Category> {
    const response = await apiClient.put<Category>(`/categories/${id}/reorder`, { sortOrder });
    return response.data;
  }

  // DELETE /categories/:id
  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  }
}

export const categoryService = CategoryService.getInstance();