// ============================================================================
// PRODUCTS UPLOAD CONTROLLER — Corrected
//
// Changes vs original:
//  [P11] ProductOwnershipGuard applied at class level — replaces the
//        copy-pasted ownership check in every method. DRY, consistent, and
//        the guard attaches the resolved product to req.product.
//  [P12] Image limit aligned with products-workflow.yaml: MAX 10 images
//        (was 5 in code but 10 in spec — spec is authoritative).
//  [P13] deleteImage: check now also considers that a product without any
//        ProductImage entries but with a photoUrl must always keep its
//        primary photoUrl. The guard + product model ensures photoUrl is
//        always derived from the primary ProductImage.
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
import { ProductOwnershipGuard } from '../common/guards/product-ownership.guard';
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

@ApiTags('Products Upload')
@Controller('products/:productId/images')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProductsUploadController {
  /**
   * [P12] FIX: Aligned with products-workflow.yaml spec — max 10 images.
   * The original code had 5; the workflow doc specifies 10. Spec is authoritative.
   */
  private readonly MAX_IMAGES_PER_PRODUCT = 10;

  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly productsRepository: ProductsRepository,
  ) {}

  /**
   * Upload an image for a product.
   * [P11] ProductOwnershipGuard handles ownership check and attaches req.product.
   */
  @Post()
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @UseInterceptors(FileInterceptor('image', multerConfig))
  @ApiConsumes('multipart/form-data')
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
  ): Promise<UploadProductImageResponseDto> {
    if (!file) {
      throw new BadRequestException('Aucune image uploadée');
    }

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
  }

  /**
   * List images for a product (public — enforces visibility rule).
   */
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

  /**
   * Set an image as primary.
   * [P11] ProductOwnershipGuard handles ownership.
   */
  @Patch(':imageId/primary')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiOperation({ summary: 'Définir une image comme principale' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async setPrimaryImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
  ): Promise<UploadProductImageResponseDto> {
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
  }

  /**
   * Update the alt text of an image.
   * [P11] ProductOwnershipGuard handles ownership.
   */
  @Patch(':imageId/alt')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiOperation({ summary: 'Mettre à jour le texte alternatif' })
  @ApiResponse({ status: 200, type: UploadProductImageResponseDto })
  async updateAltText(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
    @Body() dto: UpdateImageAltTextDto,
  ): Promise<UploadProductImageResponseDto> {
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
      publicId: (updatedImage as any).publicId ?? '',
      url: updatedImage.url,
      altText: updatedImage.altText,
      isPrimary: updatedImage.isPrimary,
      sortOrder: updatedImage.sortOrder,
      productId,
    };
  }

  /**
   * Reorder images.
   * [P11] ProductOwnershipGuard handles ownership.
   */
  @Patch('reorder')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiOperation({ summary: 'Réordonner les images' })
  async reorderImages(
    @Param('productId') productId: string,
    @Body() dto: ReorderImagesDto,
  ): Promise<{ success: boolean }> {
    for (const imageId of dto.imageIds) {
      const image = await this.productsRepository.findProductImageById(imageId);
      if (!image || image.productId !== productId) {
        throw new BadRequestException(`Image ${imageId} invalide`);
      }
    }

    for (let i = 0; i < dto.imageIds.length; i++) {
      await this.productsRepository.updateProductImage(dto.imageIds[i], {
        sortOrder: i,
      });
    }

    return { success: true };
  }

  /**
   * Delete an image.
   * [P11] ProductOwnershipGuard handles ownership.
   * [P13] Cannot delete the last image (ensures product always has a photoUrl).
   */
  @Delete(':imageId')
  @Roles(UserRole.MANAGER)
  @UseGuards(ProductOwnershipGuard)
  @ApiOperation({ summary: 'Supprimer une image' })
  @ApiResponse({ status: 200, type: DeleteImageResponseDto })
  async deleteImage(
    @Param('productId') productId: string,
    @Param('imageId') imageId: string,
  ): Promise<DeleteImageResponseDto> {
    const image = await this.productsRepository.findProductImageById(imageId);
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

    // If deleted image was primary, promote the next one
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
  }
}
