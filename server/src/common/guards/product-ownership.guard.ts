// ============================================================================
// PRODUCT OWNERSHIP GUARD
//
// Replaces the duplicated ownership check that was copy-pasted into every
// method of ProductsUploadController (uploadProductImage, setPrimaryImage,
// updateAltText, reorderImages, deleteImage).
//
// Usage: @UseGuards(JwtAuthGuard, RolesGuard, ProductOwnershipGuard)
//
// The guard reads :productId from the route params, looks up the product,
// fetches the manager profile for the current user, and verifies ownership.
// It attaches the resolved product to request.product so controllers do not
// need to re-fetch it.
// ============================================================================

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ProductsRepository } from '../../products/repositories/products.repository';

@Injectable()
export class ProductOwnershipGuard implements CanActivate {
  constructor(private readonly productsRepository: ProductsRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      params: { productId?: string };
      user: { id: string; role: string };
      product?: unknown;
    }>();

    const { productId } = request.params;
    if (!productId) return true; // guard is a no-op when productId is absent

    const product = await this.productsRepository.findById(productId, true);
    if (!product) {
      throw new NotFoundException('Produit non trouvé');
    }

    const managerProfile =
      await this.productsRepository.getManagerProfileByUserId(request.user.id);

    if (!managerProfile || product.managerProfileId !== managerProfile.id) {
      throw new ForbiddenException(
        'Vous ne pouvez modifier que vos propres produits',
      );
    }

    // Attach resolved product so the controller handler can reuse it
    request.product = product;
    return true;
  }
}
