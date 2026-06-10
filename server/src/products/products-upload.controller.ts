// ============================================================================
// PRODUCTS UPLOAD CONTROLLER - Version complète avec idempotence
// ============================================================================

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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiHeader,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { ProductOwnershipGuard } from '@/common/guards/product-ownership.guard';
import { UserRole } from '@prisma/client';
import { CloudinaryService } from '@/common/cloudinary/cloudinary.service';
import { ProductsRepository } from './repositories/products.repository';
import {
  UploadProductImageResponseDto,
  UpdateImageAltTextDto,
  ReorderImagesDto,
  DeleteImageResponseDto,
  ProductImagesListDto,
} from './dto/upload-product-image.dto';
import { multerConfig } from '@/upload/multer.config';
import { CurrentUser } from '@/interfaces/current-user.interface';
import { ProductWithRelations } from './repositories/products.repository';
import { IdempotencyService } from '@/common/services/idempotency.service';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';

@ApiTags('Products Upload')
@Controller('products/:productId/images')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsUploadController {
  private readonly MAX_IMAGES_PER_PRODUCT = 10;

  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly productsRepository: ProductsRepository,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  @Post()
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @UseInterceptors(FileInterceptor('image', multerConfig))
  @ApiConsumes('multipart/form-data')
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les uploads multiples",
    required: true,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: { type: 'string', format: 'binary' },
        isPrimary: { type: 'boolean' },
        altText: { type: 'string' },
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
    @Request() req: { user: CurrentUser; product: ProductWithRelations },
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<UploadProductImageResponseDto> {
    if (!file) {
      throw new BadRequestException('Aucune image uploadée');
    }

    return this.idempotencyService.execute(
      `upload-product-image:${productId}:${file.originalname}:${file.size}`,
      idempotencyKey,
      async () => {
        const currentImageCount =
          await this.productsRepository.countProductImages(productId);
        if (currentImageCount >= this.MAX_IMAGES_PER_PRODUCT) {
          throw new BadRequestException(
            `Maximum ${this.MAX_IMAGES_PER_PRODUCT} images par produit`,
          );
        }

        const isFirstImage = currentImageCount === 0;
        const shouldBePrimary = isPrimary === 'true' || isFirstImage;

        const result = await this.cloudinaryService.uploadFile(file, {
          subFolder: `products/${productId}`,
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

        if (shouldBePrimary && !req.product.photoUrl) {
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
      },
    );
  }

  @Get()
  @ApiOperation({ summary: "Liste des images d'un produit" })
  @ApiResponse({ status: 200, type: ProductImagesListDto })
  async getProductImages(
    @Param('productId') productId: string,
  ): Promise<ProductImagesListDto> {
    const product = await this.productsRepository.findById(productId, false);
    if (
      !product ||
      !product.isActive ||
      product.isDeleted ||
      !(product as any).managerProfile?.user?.isActive ||
      !(product as any).managerProfile?.companyIsActive
    ) {
      throw new BadRequestException('Produit non disponible');
    }

    const images = await this.productsRepository.findProductImages(productId);

    return {
      productId,
      images: images.map((img) => ({
        id: img.id,
        publicId: (img as any).publicId || '',
        url: img.url,
        altText: img.altText || '',
        isPrimary: img.isPrimary,
        sortOrder: img.sortOrder,
        productId,
      })),
      total: images.length,
    };
  }

  @Patch(':imageId/primary')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Définir une image comme principale' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async setPrimaryImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<UploadProductImageResponseDto> {
    return this.idempotencyService.execute(
      `set-primary-image:${productId}:${imageId}`,
      idempotencyKey,
      async () => {
        const image =
          await this.productsRepository.findProductImageById(imageId);
        if (!image || image.productId !== productId) {
          throw new BadRequestException('Image non trouvée');
        }

        if (image.isPrimary) {
          // Déjà l'image principale → retourner directement
          return {
            id: image.id,
            publicId: (image as any).publicId ?? '',
            url: image.url,
            altText: image.altText,
            isPrimary: image.isPrimary,
            sortOrder: image.sortOrder,
            productId,
          };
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
          photoPublicId: (updatedImage as any).publicId,
        });

        return {
          id: updatedImage.id,
          publicId: (updatedImage as any).publicId ?? '',
          url: updatedImage.url,
          altText: updatedImage.altText,
          isPrimary: updatedImage.isPrimary,
          sortOrder: updatedImage.sortOrder,
          productId,
        };
      },
    );
  }

  @Patch(':imageId/alt')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Mettre à jour le texte alternatif' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async updateAltText(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Body() dto: UpdateImageAltTextDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<UploadProductImageResponseDto> {
    return this.idempotencyService.execute(
      `update-alt-text:${productId}:${imageId}:${dto.altText}`,
      idempotencyKey,
      async () => {
        const image =
          await this.productsRepository.findProductImageById(imageId);
        if (!image || image.productId !== productId) {
          throw new BadRequestException('Image non trouvée');
        }

        if (image.altText === dto.altText) {
          return {
            id: image.id,
            publicId: (image as any).publicId ?? '',
            url: image.url,
            altText: image.altText,
            isPrimary: image.isPrimary,
            sortOrder: image.sortOrder,
            productId,
          };
        }

        const updatedImage = await this.productsRepository.updateProductImage(
          imageId,
          { altText: dto.altText },
        );

        return {
          id: updatedImage.id,
          publicId: (updatedImage as any).publicId ?? '',
          url: updatedImage.url,
          altText: updatedImage.altText,
          isPrimary: updatedImage.isPrimary,
          sortOrder: updatedImage.sortOrder,
          productId,
        };
      },
    );
  }

  @Patch('reorder')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doublons",
    required: true,
  })
  @ApiOperation({ summary: 'Réordonner les images' })
  async reorderImages(
    @Param('productId') productId: string,
    @Body() dto: ReorderImagesDto,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<{ success: boolean }> {
    const ordersKey = dto.imageIds.join('|');

    return this.idempotencyService.execute(
      `reorder-images:${productId}:${ordersKey}`,
      idempotencyKey,
      async () => {
        for (const imageId of dto.imageIds) {
          const image =
            await this.productsRepository.findProductImageById(imageId);
          if (!image || image.productId !== productId) {
            throw new BadRequestException(`Image ${imageId} invalide`);
          }
        }

        // Vérifier si l'ordre est déjà appliqué
        let alreadyApplied = true;
        for (let i = 0; i < dto.imageIds.length; i++) {
          const image = await this.productsRepository.findProductImageById(
            dto.imageIds[i],
          );
          if (image && image.sortOrder !== i) {
            alreadyApplied = false;
            break;
          }
        }

        if (alreadyApplied) {
          return { success: true };
        }

        for (let i = 0; i < dto.imageIds.length; i++) {
          await this.productsRepository.updateProductImage(dto.imageIds[i], {
            sortOrder: i,
          });
        }

        return { success: true };
      },
    );
  }

  @Delete(':imageId')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiHeader({
    name: 'idempotency-key',
    description:
      "Clé d'idempotence (UUID) pour éviter les suppressions multiples",
    required: true,
  })
  @ApiOperation({ summary: 'Supprimer une image' })
  @ApiResponse({ status: 200, type: DeleteImageResponseDto })
  async deleteImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<DeleteImageResponseDto> {
    return this.idempotencyService.execute(
      `delete-image:${productId}:${imageId}`,
      idempotencyKey,
      async () => {
        const image =
          await this.productsRepository.findProductImageById(imageId);
        if (!image || image.productId !== productId) {
          throw new BadRequestException('Image non trouvée');
        }

        const imageCount =
          await this.productsRepository.countProductImages(productId);
        if (imageCount === 1) {
          throw new BadRequestException(
            'Impossible de supprimer la seule image du produit. Le produit doit toujours avoir une image principale.',
          );
        }

        if ((image as any).publicId) {
          await this.cloudinaryService.deleteFile((image as any).publicId);
        }

        await this.productsRepository.deleteProductImage(imageId);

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
              photoPublicId: (nextImage as any).publicId,
            });
          }
        }

        return { success: true, deletedId: imageId };
      },
    );
  }
}
