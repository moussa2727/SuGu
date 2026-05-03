/**
 * Service d'upload de fichiers
 * Correspondance stricte avec les endpoints backend
 */
import { ApiResponse } from '@/src/types/auth.types';
import {
  UploadResponse,
  ProfileUploadResponse,
} from '@/src/types/upload.types';
import { authService } from './auth.service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

class UploadService {
  private getAuthHeaders() {
    const token = authService.getToken();
    return {
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async httpRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    // L'API_BASE_URL contient déjà /api/v1, donc on ajoute juste l'endpoint
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        credentials: 'include',
        headers: this.getAuthHeaders(),
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: {
            message: data.message || data.error || `Erreur ${response.status}`,
            code: response.status.toString(),
            details: data,
          },
        };
      }

      return {
        success: true,
        data: data.data ?? data,
        message: data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: 'Erreur de connexion au serveur',
          code: 'NETWORK_ERROR',
          details: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // File Upload
  // ============================================================================

  async uploadFile(file: File): Promise<ApiResponse<UploadResponse>> {
    const formData = new FormData();
    formData.append('file', file);

    return this.httpRequest<UploadResponse>('/uploads', {
      method: 'POST',
      body: formData,
      headers: {
        // Pas de Content-Type pour FormData, le navigateur le définit automatiquement
      },
    });
  }

  async uploadProfilePicture(
    file: File
  ): Promise<ApiResponse<ProfileUploadResponse>> {
    const formData = new FormData();
    formData.append('avatar', file);

    return this.httpRequest<ProfileUploadResponse>('/uploads/profile', {
      method: 'POST',
      body: formData,
      headers: {
        // Pas de Content-Type pour FormData, le navigateur le définit automatiquement
      },
    });
  }

  // ============================================================================
  // Upload Validation
  // ============================================================================

  validateFile(
    file: File,
    validation: {
      maxSize: number;
      allowedTypes: string[];
      allowedMimeTypes: string[];
    }
  ): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Vérifier la taille
    if (file.size > validation.maxSize) {
      errors.push(
        `Le fichier est trop volumineux (${(file.size / 1024 / 1024).toFixed(2)}MB). Maximum autorisé : ${(
          validation.maxSize /
          1024 /
          1024
        ).toFixed(2)}MB`
      );
    }

    // Vérifier le type de fichier
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (
      !fileExtension ||
      !validation.allowedTypes.includes(`.${fileExtension}`)
    ) {
      errors.push(
        `Type de fichier non autorisé. Types autorisés : ${validation.allowedTypes.join(
          ', '
        )}`
      );
    }

    // Vérifier le MIME type
    if (!validation.allowedMimeTypes.includes(file.type)) {
      errors.push(
        `Type MIME non autorisé. Types MIME autorisés : ${validation.allowedMimeTypes.join(
          ', '
        )}`
      );
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // ============================================================================
  // Utilitaires
  // ============================================================================

  getFileExtension(filename: string): string {
    return filename.split('.').pop()?.toLowerCase() || '';
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  isImageFile(file: File): boolean {
    return file.type.startsWith('image/');
  }

  isPdfFile(file: File): boolean {
    return file.type === 'application/pdf';
  }

  isDocumentFile(file: File): boolean {
    const documentTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'text/csv',
    ];
    return documentTypes.includes(file.type);
  }
}

export const uploadService = new UploadService();
