// cloudinary.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import { ConfigService } from '@nestjs/config';

export interface CloudinaryUploadResult {
  publicId: string;
  url: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

export interface CloudinaryTransformation {
  quality?: string | number;
  fetch_format?: string;
  gravity?: string;
  crop?: string;
  width?: number;
  height?: number;
}

export interface CloudinaryUploadOptions {
  subFolder?: string; // 'profiles' | 'products' | 'documents/factures'
  transformations?: CloudinaryTransformation[];
  publicId?: string;
  resourceType?: 'auto' | 'image' | 'raw';
}

export interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  [key: string]: unknown;
}

export interface CloudinaryUploadResponse extends CloudinaryResource {
  [key: string]: unknown;
}

export interface CloudinaryDeleteResponse {
  result: string;
  [key: string]: unknown;
}

export interface CloudinaryResourcesResponse {
  resources: CloudinaryResource[];
  [key: string]: unknown;
}

export interface CloudinaryUsageResponse {
  credits?: { usage?: number; [key: string]: unknown };
  objects?: { usage?: number; [key: string]: unknown };
  bandwidth?: { usage?: number; [key: string]: unknown };
  storage?: { usage?: number; [key: string]: unknown };
  [key: string]: unknown;
}

export interface CloudinaryStats {
  credits?: number;
  objects?: number;
  bandwidth?: number;
  storage?: number;
}

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly BASE_FOLDER = 'uploads/SuGu';

  constructor(private configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
      url: this.configService.get<string>('CLOUDINARY_URL'),
      secure: true,
    });
  }

  // ==================== HELPERS PRIVÉS ====================

  /**
   * Construit le chemin complet dans Cloudinary
   * @param subFolder - Sous-dossier (ex: 'profiles', 'products', 'documents/factures')
   * @returns Chemin complet ex: 'uploads/SuGu/profiles'
   */
  private buildFolderPath(subFolder?: string): string {
    if (!subFolder) {
      return this.BASE_FOLDER;
    }
    // Nettoyer le subFolder (enlever les slashs au début/fin)
    const cleanSubFolder = subFolder.replace(/^\/+|\/+$/g, '');
    return `${this.BASE_FOLDER}/${cleanSubFolder}`;
  }

  /**
   * Génère un publicId unique
   */
  private generatePublicId(prefix?: string): string {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 10000);
    const base = prefix
      ? `${prefix}-${timestamp}-${random}`
      : `${timestamp}-${random}`;
    return base.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  }

  // ==================== UPLOADS ====================

  /**
   * Upload un fichier (Buffer ou Stream) vers Cloudinary
   */
  async uploadFile(
    file: Express.Multer.File,
    options?: CloudinaryUploadOptions,
  ): Promise<CloudinaryUploadResult> {
    const folder = this.buildFolderPath(options?.subFolder);
    const publicId =
      options?.publicId ||
      this.generatePublicId(options?.subFolder?.replace(/\//g, '-'));

    this.logger.debug(
      `Uploading to Cloudinary: folder=${folder}, publicId=${publicId}`,
    );

    try {
      const result = await new Promise<CloudinaryUploadResponse>(
        (resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              resource_type: options?.resourceType || 'auto',
              folder,
              public_id: publicId,
              transformation: options?.transformations || [
                { quality: 'auto' },
                { fetch_format: 'auto' },
              ],
            },
            (error, result) => {
              if (error) {
                reject(
                  new Error(
                    `Cloudinary upload failed: ${error instanceof Error ? error.message : JSON.stringify(error)}`,
                  ),
                );
              } else if (result) {
                resolve(result);
              } else {
                reject(new Error('No result from Cloudinary'));
              }
            },
          );

          const readableStream = new Readable();
          readableStream.push(file.buffer);
          readableStream.push(null);
          readableStream.pipe(uploadStream);
        },
      );

      if (!result?.secure_url) {
        throw new Error("Échec de l'upload Cloudinary");
      }

      this.logger.log(`File uploaded: ${result.public_id}`);

      return {
        publicId: result.public_id,
        url: result.secure_url,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
      };
    } catch (error) {
      this.logger.error(
        `Upload error: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error instanceof Error ? error : new Error(String(error));
    }
  }

  /**
   * Upload d'un Buffer (PDF, etc.) vers Cloudinary
   */
  async uploadBuffer(
    buffer: Buffer,
    options?: CloudinaryUploadOptions,
  ): Promise<CloudinaryUploadResult> {
    const folder = this.buildFolderPath(options?.subFolder);
    const publicId =
      options?.publicId ||
      this.generatePublicId(options?.subFolder?.replace(/\//g, '-'));

    this.logger.debug(
      `Uploading buffer to Cloudinary: folder=${folder}, publicId=${publicId}`,
    );

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: options?.resourceType || 'auto',
          folder,
          public_id: publicId,
          transformation: options?.transformations,
        },
        (error, result) => {
          if (error) {
            reject(new Error(`Cloudinary upload failed: ${error.message}`));
          } else if (result) {
            this.logger.log(`Buffer uploaded: ${result.public_id}`);
            resolve({
              publicId: result.public_id,
              url: result.secure_url,
              width: result.width,
              height: result.height,
              format: result.format,
              bytes: result.bytes,
            });
          } else {
            reject(new Error('No result from Cloudinary'));
          }
        },
      );
      uploadStream.end(buffer);
    });
  }

  /**
   * Upload depuis une URL distante
   */
  async uploadFromUrl(
    url: string,
    options?: CloudinaryUploadOptions,
  ): Promise<CloudinaryUploadResult> {
    const folder = this.buildFolderPath(options?.subFolder);
    const publicId = options?.publicId || this.generatePublicId();

    this.logger.debug(`Uploading from URL: ${url}`);

    try {
      const result = await cloudinary.uploader.upload(url, {
        folder,
        public_id: publicId,
        resource_type: options?.resourceType || 'auto',
        transformation: options?.transformations,
      });

      return {
        publicId: result.public_id,
        url: result.secure_url,
        width: result.width,
        height: result.height,
        format: result.format,
        bytes: result.bytes,
      };
    } catch (error) {
      this.logger.error(
        `Upload from URL error: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  // ==================== DOWNLOADS ====================

  /**
   * Télécharge un fichier depuis Cloudinary
   */
  async downloadFile(publicId: string): Promise<Buffer> {
    const url = cloudinary.url(publicId, {
      secure: true,
      resource_type: 'auto',
    });

    this.logger.debug(`Downloading from: ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  /**
   * Récupère l'URL publique d'un fichier
   */
  getFileUrl(
    publicId: string,
    options?: {
      width?: number;
      height?: number;
      crop?: string;
      quality?: string | number;
      format?: string;
    },
  ): string {
    if (!publicId) return '';

    // Si c'est déjà une URL complète
    if (publicId.startsWith('http://') || publicId.startsWith('https://')) {
      return publicId;
    }

    return cloudinary.url(publicId, {
      secure: true,
      width: options?.width,
      height: options?.height,
      crop: options?.crop || 'fill',
      quality: options?.quality || 'auto',
      fetch_format: options?.format || 'auto',
    });
  }

  // ==================== DELETIONS ====================

  /**
   * Supprime un fichier
   */
  async deleteFile(publicId: string): Promise<boolean> {
    try {
      const result = (await cloudinary.uploader.destroy(
        publicId,
      )) as CloudinaryDeleteResponse;
      const success = result.result === 'ok';
      if (success) {
        this.logger.log(`File deleted: ${publicId}`);
      } else {
        this.logger.warn(`File not found or already deleted: ${publicId}`);
      }
      return success;
    } catch (error) {
      this.logger.error(
        `Delete error: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }

  /**
   * Supprime plusieurs fichiers
   */
  async deleteFiles(
    publicIds: string[],
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const publicId of publicIds) {
      const result = await this.deleteFile(publicId);
      if (result) {
        success++;
      } else {
        failed++;
      }
    }

    this.logger.log(`Bulk delete: ${success} success, ${failed} failed`);
    return { success, failed };
  }

  // ==================== UTILITAIRES ====================

  /**
   * Vérifie si un fichier existe
   */
  async fileExists(publicId: string): Promise<boolean> {
    try {
      const result = (await cloudinary.api.resource(
        publicId,
      )) as CloudinaryResource;
      return !!result;
    } catch {
      return false;
    }
  }

  /**
   * Nettoie les fichiers orphelins
   */
  async cleanupOrphanedFiles(validPublicIds: string[]): Promise<string[]> {
    try {
      const response = (await cloudinary.api.resources({
        type: 'upload',
        prefix: this.BASE_FOLDER,
        max_results: 500,
      })) as CloudinaryResourcesResponse;

      const resources = response.resources || [];
      const allIds = resources.map((r: CloudinaryResource) => r.public_id);
      const orphanedIds = allIds.filter((id) => !validPublicIds.includes(id));

      for (const id of orphanedIds) {
        await this.deleteFile(id);
      }

      this.logger.log(`Orphaned files cleaned: ${orphanedIds.length}`);
      return orphanedIds;
    } catch (error) {
      this.logger.error(
        `Cleanup error: ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
  }

  /**
   * Récupère les statistiques d'utilisation
   */
  async getStats(): Promise<CloudinaryStats | null> {
    try {
      const usage = (await cloudinary.api.usage()) as CloudinaryUsageResponse;
      return {
        credits: usage.credits?.usage,
        objects: usage.objects?.usage,
        bandwidth: usage.bandwidth?.usage,
        storage: usage.storage?.usage,
      };
    } catch (error) {
      this.logger.error(
        `Stats error: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  /**
   * Transforme une image (retourne l'URL transformée)
   */
  transformImage(
    publicId: string,
    transformations: {
      width?: number;
      height?: number;
      crop?: 'fill' | 'limit' | 'fit' | 'scale' | 'pad' | 'lfill';
      quality?: number | 'auto';
      format?: 'jpg' | 'png' | 'webp' | 'avif';
    },
  ): string {
    return cloudinary.url(publicId, {
      secure: true,
      width: transformations.width,
      height: transformations.height,
      crop: transformations.crop || 'limit',
      quality: transformations.quality || 'auto',
      fetch_format: transformations.format || 'auto',
    });
  }

  /**
   * Récupère l'URL d'une ressource avec transformations par défaut
   */
  getOptimizedUrl(publicId: string, width?: number, height?: number): string {
    return this.getFileUrl(publicId, {
      width: width || 800,
      height: height || 800,
      crop: 'limit',
      quality: 'auto',
      format: 'webp',
    });
  }
}
