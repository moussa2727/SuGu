/**
 * Types pour l'upload de fichiers
 * Correspondance stricte avec les DTOs et schéma Prisma du backend
 */

// ============================================================================
// Upload Response
// ============================================================================

export interface UploadResponse {
  message: string;
  publicId: string;
  url: string;
  size: number;
  mimetype: string;
}

export interface ProfileUploadResponse {
  message: string;
  publicId: string;
  url: string;
}

export interface UploadProgress {
  file: File;
  progress: number;
  status: 'uploading' | 'completed' | 'error';
  error?: string;
}

export interface UploadResult {
  url: string;
  publicId: string;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Upload Data
// ============================================================================

export interface UploadData {
  file: File;
  folder?: string;
  transformations?: Array<{
    width?: number;
    height?: number;
    crop?: string;
    gravity?: string;
    quality?: string;
    fetch_format?: string;
  }>;
}

export interface ProfileUploadData {
  profile: File;
}

// ============================================================================
// Upload Validation
// ============================================================================

export interface UploadValidation {
  maxSize: number;
  allowedTypes: string[];
  allowedMimeTypes: string[];
}

export interface UploadValidationResult {
  valid: boolean;
  errors: string[];
  warnings?: string[];
}
