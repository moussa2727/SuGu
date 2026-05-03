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
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { CloudinaryService } from '@/common/cloudinary/cloudinary.service';
import { ProductsRepository } from '@/products/repositories/products.repository';
import {
  UploadProductImageResponseDto,
  UpdateImageAltTextDto,
  ReorderImagesDto,
  DeleteImageResponseDto,
  ProductImagesListDto,
} from '@/products/dto/upload-product-image.dto';
import { multerConfig } from '@/upload/multer.config';
import { CurrentUser } from '@/interfaces/current-user.interface';

@ApiTags('Products Upload')
@Controller('products/:productId/images')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsUploadController {
  private readonly MAX_IMAGES_PER_PRODUCT = 5;

  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly productsRepository: ProductsRepository,
  ) {}

  /**
   * Upload une image produit
   *  MANAGER uniquement
   */
  @Post()
  @Roles(UserRole.MANAGER)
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
    const userRole = req.user.role;

    if (userRole !== UserRole.MANAGER) {
      throw new BadRequestException(
        'Seul un manager peut gérer les images produits',
      );
    }

    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new BadRequestException(
        'Vous ne pouvez modifier que vos propres produits',
      );
    }

    //  Vérifier la limite de 5 images
    const currentImageCount =
      await this.productsRepository.countProductImages(productId);
    if (currentImageCount >= this.MAX_IMAGES_PER_PRODUCT) {
      throw new BadRequestException(
        `Maximum ${this.MAX_IMAGES_PER_PRODUCT} images par produit`,
      );
    }

    const isFirstImage = currentImageCount === 0;
    const shouldBePrimary = isPrimary === 'true' || isFirstImage;

    // Upload vers Cloudinary
    const result = await this.cloudinaryService.uploadFile(file, {
      folder: 'uploads/SuGu/products',
      transformations: [
        { width: 800, height: 800, crop: 'fill' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });

    if (shouldBePrimary) {
      await this.productsRepository.updateManyProductImages(
        { productId },
        { isPrimary: false },
      );
    }

    const productImage = await this.productsRepository.createProductImage({
      product: { connect: { id: productId } },
      url: result.url,
      publicId: result.publicId,
      altText: altText || null,
      isPrimary: shouldBePrimary,
      sortOrder: currentImageCount,
    });

    if (shouldBePrimary && !product.photoUrl) {
      await this.productsRepository.update(productId, {
        photoUrl: result.url,
        photoPublicId: result.publicId,
      });
    }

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
   *  Public (visibilité stricte)
   */
  @Get()
  @ApiOperation({ summary: "Liste des images d'un produit" })
  @ApiResponse({ status: 200, type: ProductImagesListDto })
  async getProductImages(
    @Param('productId') productId: string,
  ): Promise<ProductImagesListDto> {
    //  Vérifier la visibilité publique
    const product = await this.productsRepository.findById(productId, false);
    if (!product || !product.isActive || product.isDeleted) {
      throw new BadRequestException('Produit non disponible');
    }
    if (
      !product.managerProfile?.user?.isActive ||
      !product.managerProfile?.companyIsActive
    ) {
      throw new BadRequestException('Produit non disponible');
    }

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
   *  MANAGER uniquement
   */
  @Patch(':imageId/primary')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Définir une image comme principale' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async setPrimaryImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Request() req: { user: CurrentUser },
  ): Promise<UploadProductImageResponseDto> {
    const userId = req.user.id;

    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new BadRequestException('Accès non autorisé');
    }

    const image = await this.productsRepository.findProductImageById(imageId);
    if (!image || image.productId !== productId) {
      throw new BadRequestException('Image non trouvée');
    }

    await this.productsRepository.updateManyProductImages(
      { productId },
      { isPrimary: false },
    );

    const updatedImage = await this.productsRepository.updateProductImage(
      imageId,
      { isPrimary: true },
    );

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
   * Mettre à jour le texte alternatif d'une image
   *  MANAGER uniquement
   */
  @Patch(':imageId/alt')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Mettre à jour le texte alternatif' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async updateAltText(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Body() dto: UpdateImageAltTextDto,
    @Request() req: { user: CurrentUser },
  ): Promise<UploadProductImageResponseDto> {
    const userId = req.user.id;

    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new BadRequestException('Accès non autorisé');
    }

    const image = await this.productsRepository.findProductImageById(imageId);
    if (!image || image.productId !== productId) {
      throw new BadRequestException('Image non trouvée');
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
   *  MANAGER uniquement
   */
  @Patch('reorder')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Réordonner les images' })
  @ApiResponse({ status: 200 })
  async reorderImages(
    @Param('productId') productId: string,
    @Body() dto: ReorderImagesDto,
    @Request() req: { user: CurrentUser },
  ): Promise<{ success: boolean }> {
    const userId = req.user.id;

    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new BadRequestException('Accès non autorisé');
    }

    // Vérifier que toutes les images appartiennent au produit
    for (const imageId of dto.imageIds) {
      const image = await this.productsRepository.findProductImageById(imageId);
      if (!image || image.productId !== productId) {
        throw new BadRequestException(`Image ${imageId} invalide`);
      }
    }

    // Mettre à jour l'ordre
    for (let i = 0; i < dto.imageIds.length; i++) {
      await this.productsRepository.updateProductImage(dto.imageIds[i], {
        sortOrder: i,
      });
    }

    return { success: true };
  }

  /**
   * Supprimer une image
   *  MANAGER uniquement
   */
  @Delete(':imageId')
  @Roles(UserRole.MANAGER)
  @ApiOperation({ summary: 'Supprimer une image' })
  @ApiResponse({ status: 200, type: DeleteImageResponseDto })
  async deleteImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Request() req: { user: CurrentUser },
  ): Promise<DeleteImageResponseDto> {
    const userId = req.user.id;

    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new BadRequestException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(userId);
    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new BadRequestException('Accès non autorisé');
    }

    const image = await this.productsRepository.findProductImageById(imageId);
    if (!image || image.productId !== productId) {
      throw new BadRequestException('Image non trouvée');
    }

    //  Vérifier que ce n'est pas la dernière image
    const imageCount =
      await this.productsRepository.countProductImages(productId);
    if (imageCount === 1) {
      throw new BadRequestException(
        'Impossible de supprimer la seule image du produit',
      );
    }

    // Supprimer de Cloudinary
    if (image.publicId) {
      await this.cloudinaryService.deleteFile(image.publicId);
    }

    // Supprimer de la base
    await this.productsRepository.deleteProductImage(imageId);

    //  Si c'était l'image principale, promouvoir la suivante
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
      }
    }

    return {
      success: true,
      deletedId: imageId,
    };
  }
}
