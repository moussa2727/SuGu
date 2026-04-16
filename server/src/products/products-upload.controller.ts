import {
  Controller,
  Post,
  Patch,
  Delete,
  Get,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
  Request,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { ProductsRepository } from './repositories/products.repository';
import {
  UploadProductImageResponseDto,
  UpdateImageAltTextDto,
  ReorderImagesDto,
  DeleteImageResponseDto,
  ProductImagesListDto,
} from './dto/upload-product-image.dto';
import { multerConfig } from '../upload/multer.config';
import type { CurrentUser } from '../interfaces/current-user.interface';

@ApiTags('Products Upload')
@Controller('products/:productId/images')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsUploadController {
  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly productsRepository: ProductsRepository,
  ) {}

  /**
   * Upload une image produit vers Cloudinary
   */
  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @UseInterceptors(FileInterceptor('image', multerConfig))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Fichier image (jpg, png, webp)',
        },
        isPrimary: {
          type: 'boolean',
          description: 'Définir comme image principale',
        },
        altText: { type: 'string', description: 'Texte alternatif' },
      },
    },
  })
  @ApiOperation({ summary: 'Upload une image produit' })
  @ApiResponse({ status: 201, type: UploadProductImageResponseDto })
  async uploadProductImage(
    @Param('productId') productId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('isPrimary') isPrimary: string,
    @Body('altText') altText: string,
    @Request() req: { user: CurrentUser },
  ): Promise<UploadProductImageResponseDto> {
    if (!file) {
      throw new BadRequestException('Aucune image uploadée');
    }

    const userId = req.user.id;
    const userRole = req.user.role as UserRole;

    // Vérifier que le produit existe et appartient au manager
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER) {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new BadRequestException(
          'Vous ne pouvez modifier que vos propres produits',
        );
      }
    }

    // Upload vers Cloudinary
    const result = await this.cloudinaryService.uploadFile(file, {
      folder: 'products',
      transformations: [
        { width: 800, height: 800, crop: 'fill' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });

    // Créer l'entrée ProductImage en base
    const productImage = await this.productsRepository.createProductImage({
      product: { connect: { id: productId } },
      url: result.url,
      publicId: result.publicId,
      altText: altText || null,
      isPrimary: isPrimary === 'true',
      sortOrder: 0,
    });

    return {
      id: productImage.id,
      publicId: result.publicId,
      url: result.url,
      altText: productImage.altText,
      isPrimary: productImage.isPrimary,
      sortOrder: productImage.sortOrder,
      productId,
    };
  }

  /**
   * Liste des images d'un produit
   */
  @Get()
  @ApiOperation({ summary: "Liste des images d'un produit" })
  @ApiResponse({ status: 200, type: ProductImagesListDto })
  async getProductImages(
    @Param('productId') productId: string,
  ): Promise<ProductImagesListDto> {
    const images = await this.productsRepository.findProductImages(productId);

    return {
      productId,
      images: images.map((img) => ({
        id: img.id,
        publicId: img.publicId || '',
        url: img.url,
        altText: img.altText || '',
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
        productId,
      })),
      total: images.length,
    };
  }

  /**
   * Définir une image comme principale
   */
  @Patch(':imageId/primary')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Définir une image comme principale' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async setPrimaryImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Request() req: { user: CurrentUser },
  ): Promise<UploadProductImageResponseDto> {
    const userId = req.user.id;
    const userRole = req.user.role as UserRole;

    // Vérifier le produit
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER) {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new BadRequestException('Accès non autorisé');
      }
    }

    // Mettre toutes les images à isPrimary = false
    await this.productsRepository.updateManyProductImages(
      { productId },
      { isPrimary: false },
    );

    // Mettre l'image sélectionnée à isPrimary = true
    const updatedImage = await this.productsRepository.updateProductImage(
      imageId,
      { isPrimary: true },
    );

    // Mettre à jour le produit avec la nouvelle photoUrl
    await this.productsRepository.update(productId, {
      photoUrl: updatedImage.url,
      photoPublicId: updatedImage.publicId,
    });

    return {
      id: updatedImage.id,
      publicId: updatedImage.publicId ?? '',
      url: updatedImage.url,
      altText: updatedImage.altText,
      isPrimary: updatedImage.isPrimary,
      sortOrder: updatedImage.sortOrder,
      productId,
    };
  }

  /**
   * Mettre à jour le texte alternatif
   */
  @Patch(':imageId/alt')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Mettre à jour le texte alternatif' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async updateAltText(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Body() dto: UpdateImageAltTextDto,
    @Request() req: { user: CurrentUser },
  ): Promise<UploadProductImageResponseDto> {
    const userId = req.user.id;
    const userRole = req.user.role as UserRole;

    // Vérifier le produit
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER) {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new BadRequestException('Accès non autorisé');
      }
    }

    const updatedImage = await this.productsRepository.updateProductImage(
      imageId,
      { altText: dto.altText },
    );

    return {
      id: updatedImage.id,
      publicId: updatedImage.publicId ?? '',
      url: updatedImage.url,
      altText: updatedImage.altText,
      isPrimary: updatedImage.isPrimary,
      sortOrder: updatedImage.sortOrder,
      productId,
    };
  }

  /**
   * Réordonner les images
   */
  @Patch('reorder')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Réordonner les images' })
  @ApiResponse({ status: 200 })
  async reorderImages(
    @Param('productId') productId: string,
    @Body() dto: ReorderImagesDto,
    @Request() req: { user: CurrentUser },
  ): Promise<void> {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Vérifier le produit
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER) {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new BadRequestException('Accès non autorisé');
      }
    }

    // Mettre à jour l'ordre
    for (let i = 0; i < dto.imageIds.length; i++) {
      await this.productsRepository.updateProductImage(dto.imageIds[i], {
        sortOrder: i,
      });
    }
  }

  /**
   * Supprimer une image
   */
  @Delete(':imageId')
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Supprimer une image' })
  @ApiResponse({ status: 200, type: DeleteImageResponseDto })
  async deleteImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Request() req: { user: CurrentUser },
  ): Promise<DeleteImageResponseDto> {
    const userId = req.user.id;
    const userRole = req.user.role;

    // Vérifier le produit
    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    // Vérifier les permissions
    if (userRole === UserRole.MANAGER) {
      const managerProfile =
        await this.productsRepository.getManagerProfileByUserId(userId);
      if (!managerProfile || product.managerProfileId !== managerProfile.id) {
        throw new BadRequestException('Accès non autorisé');
      }
    }

    // Récupérer l'image
    const image = await this.productsRepository.findProductImageById(imageId);

    if (!image) {
      throw new BadRequestException('Image non trouvée');
    }

    // Supprimer de Cloudinary
    if (image.publicId) {
      await this.cloudinaryService.deleteFile(image.publicId);
    }

    // Supprimer de la base
    await this.productsRepository.deleteProductImage(imageId);

    // Si c'était l'image principale, mettre à jour le produit
    if (image.isPrimary) {
      const nextImage = await this.productsRepository.findFirstProductImage(
        { productId },
        { sortOrder: 'asc' },
      );

      if (nextImage) {
        await this.productsRepository.updateProductImage(nextImage.id, {
          isPrimary: true,
        });
        await this.productsRepository.update(productId, {
          photoUrl: nextImage.url,
          photoPublicId: nextImage.publicId,
        });
      } else {
        // Plus d'images, mettre photoUrl à null
        await this.productsRepository.update(productId, {
          photoUrl: undefined,
          photoPublicId: undefined,
        });
      }
    }

    return {
      success: true,
      deletedId: imageId,
    };
  }
}
