// ============================================================================
// SERVICE - CATEGORIES
// ============================================================================
// services/category.service.ts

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

  async getAllCategories(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories');
    return response.data;
  }

  async getCategoryTree(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories/tree');
    return response.data;
  }

  async getCategoryBySlug(slug: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/slug/${slug}`);
    return response.data;
  }

  async getCategorySubtree(id: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/${id}/subtree`);
    return response.data;
  }

  async getCategoryById(id: string): Promise<Category> {
    const response = await apiClient.get<Category>(`/categories/${id}`);
    return response.data;
  }

  // ==================== MANAGER/ADMIN ROUTES ====================

  async getAllCategoriesForManager(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories/all');
    return response.data;
  }

  async getFullCategoryTree(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>('/categories/all/tree');
    return response.data;
  }

  // ==================== ADMIN ROUTES ====================

  async createCategory(data: CreateCategoryData): Promise<Category> {
    const response = await apiClient.post<Category>('/categories', data);
    return response.data;
  }

  async updateCategory(id: string, data: UpdateCategoryData): Promise<Category> {
    const response = await apiClient.put<Category>(`/categories/${id}`, data);
    return response.data;
  }

  async reorderCategories(orders: ReorderCategoryData[]): Promise<{ success: boolean }> {
    const response = await apiClient.post<{ success: boolean }>('/categories/reorder/bulk', { orders });
    return response.data;
  }

  async reorderCategory(id: string, sortOrder: number): Promise<Category> {
    const response = await apiClient.put<Category>(`/categories/${id}/reorder`, { sortOrder });
    return response.data;
  }

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  }
}

export const categoryService = CategoryService.getInstance();