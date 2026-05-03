/**
 * Service de gestion des tags
 * Correspondance stricte avec les endpoints backend
 */
import {
  Tag,
  ProductTag,
  CreateTagData,
  UpdateTagData,
  TagQuery,
} from '@/src/types/tags.types';
import { ApiResponse } from '../types/auth.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Service de gestion des tags
 */
class TagsService {
  private readonly baseUrl = `${API_BASE_URL}/tags`;

  // ============================================================================
  // CRUD Operations pour les Tags
  // ============================================================================

  /**
   * Créer un nouveau tag
   */
  async create(data: CreateTagData): Promise<ApiResponse<Tag>> {
    return this.httpRequest<Tag>(this.baseUrl, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Récupérer tous les tags
   */
  async findAll(query?: TagQuery): Promise<ApiResponse<Tag[]>> {
    // Le backend ne supporte pas les query params pour findAll()
    // Retourne directement Tag[]
    return this.httpRequest<Tag[]>(this.baseUrl, {
      method: 'GET',
    });
  }

  /**
   * Récupérer un tag par ID
   */
  async findOne(id: string): Promise<ApiResponse<Tag>> {
    return this.httpRequest<Tag>(`${this.baseUrl}/${id}`, {
      method: 'GET',
    });
  }

  /**
   * Récupérer un tag par slug
   */
  async findBySlug(slug: string): Promise<ApiResponse<Tag>> {
    return this.httpRequest<Tag>(`${this.baseUrl}/slug/${slug}`, {
      method: 'GET',
    });
  }

  /**
   * Mettre à jour un tag
   */
  async update(id: string, data: UpdateTagData): Promise<ApiResponse<Tag>> {
    return this.httpRequest<Tag>(`${this.baseUrl}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Supprimer un tag
   */
  async remove(id: string): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Product-Tag Relations
  // ============================================================================

  /**
   * Ajouter un tag à un produit
   */
  async addTagToProduct(
    productId: string,
    tagId: string
  ): Promise<ApiResponse<ProductTag>> {
    return this.httpRequest<ProductTag>(
      `${this.baseUrl}/products/${productId}/tags/${tagId}`,
      {
        method: 'POST',
      }
    );
  }

  /**
   * Retirer un tag d'un produit
   */
  async removeTagFromProduct(
    productId: string,
    tagId: string
  ): Promise<ApiResponse<void>> {
    return this.httpRequest<void>(
      `${this.baseUrl}/products/${productId}/tags/${tagId}`,
      {
        method: 'DELETE',
      }
    );
  }

  /**
   * Récupérer les tags d'un produit
   */
  async getProductTags(productId: string): Promise<ApiResponse<Tag[]>> {
    return this.httpRequest<Tag[]>(
      `${this.baseUrl}/products/${productId}/tags`,
      {
        method: 'GET',
      }
    );
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Méthode générique pour les requêtes HTTP
   */
  private async httpRequest<T>(
    url: string,
    options: RequestInit
  ): Promise<ApiResponse<T>> {
    try {
      const token = this.getToken();

      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: {
            message: errorData.message || `Erreur ${response.status}`,
            code: response.status.toString(),
          },
        };
      }

      const data = await response.json();
      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Erreur réseau',
          code: 'NETWORK_ERROR',
        },
      };
    }
  }

  /**
   * Récupérer le token d'authentification
   */
  private getToken(): string | null {
    if (typeof window === 'undefined') return null;

    // Essayer d'abord les cookies
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'access_token') {
        return decodeURIComponent(value);
      }
    }

    // Fallback LocalStorage
    try {
      return localStorage.getItem('access_token');
    } catch {
      return null;
    }
  }
}

// Instance singleton
export const tagsService = new TagsService();
