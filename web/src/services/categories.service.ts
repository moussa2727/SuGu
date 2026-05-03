/**
 * Service de gestion des catégories
 * Correspondance stricte avec les endpoints backend
 */
import {
  Category,
  CategoryTree,
  CreateCategoryData,
  UpdateCategoryData,
  CategoryQuery,
} from '@/src/types/categories.types';
import { ApiResponse } from '../types/auth.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Service de gestion des catégories
 */
class CategoriesService {
  private readonly baseUrl = `${API_BASE_URL}/categories`;

  // ============================================================================
  // CRUD Operations
  // ============================================================================

  /**
   * Créer une nouvelle catégorie
   */
  async create(data: CreateCategoryData): Promise<ApiResponse<Category>> {
    return authService.httpRequest<Category>(this.baseUrl, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Récupérer toutes les catégories (liste plate)
   */
  async findAll(query?: CategoryQuery): Promise<ApiResponse<Category[]>> {
    // Le backend ne supporte pas les query params pour findAll()
    // Retourne directement Category[]
    return authService.httpRequest<Category[]>(this.baseUrl, {
      method: 'GET',
    });
  }

  /**
   * Récupérer l'arborescence complète des catégories
   */
  async getTree(): Promise<ApiResponse<CategoryTree[]>> {
    return authService.httpRequest<CategoryTree[]>(`${this.baseUrl}/tree`, {
      method: 'GET',
    });
  }

  /**
   * Récupérer le sous-arbre d'une catégorie
   */
  async getSubtree(id: string): Promise<ApiResponse<CategoryTree>> {
    return authService.httpRequest<CategoryTree>(
      `${this.baseUrl}/${id}/subtree`,
      {
        method: 'GET',
      }
    );
  }

  /**
   * Récupérer une catégorie par ID
   */
  async findOne(id: string): Promise<ApiResponse<Category>> {
    return authService.httpRequest<Category>(`${this.baseUrl}/${id}`, {
      method: 'GET',
    });
  }

  /**
   * Récupérer une catégorie par slug
   */
  async findBySlug(slug: string): Promise<ApiResponse<Category>> {
    return authService.httpRequest<Category>(`${this.baseUrl}/slug/${slug}`, {
      method: 'GET',
    });
  }

  /**
   * Mettre à jour une catégorie
   */
  async update(
    id: string,
    data: UpdateCategoryData
  ): Promise<ApiResponse<Category>> {
    return authService.httpRequest<Category>(`${this.baseUrl}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Réordonner une catégorie
   */
  async reorder(id: string, sortOrder: number): Promise<ApiResponse<Category>> {
    return authService.httpRequest<Category>(`${this.baseUrl}/${id}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ sortOrder }),
    });
  }

  /**
   * Supprimer une catégorie
   */
  async delete(id: string): Promise<ApiResponse<void>> {
    return authService.httpRequest<void>(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
    });
  }
}

// Instance singleton
export const categoriesService = new CategoriesService();
