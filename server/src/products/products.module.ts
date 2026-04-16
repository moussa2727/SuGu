import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsGateway } from './products.gateway';
import { ProductsController } from './products.controller';
import { ProductsUploadController } from './products-upload.controller';
import { ProductsRepository } from './repositories/products.repository';
import { PrismaModule } from '../database/prisma.module';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';
import { RealTimeSalesService } from '../common/events/real-time-sales.service';

@Module({
  imports: [PrismaModule, CloudinaryModule],
  controllers: [ProductsController, ProductsUploadController],
  providers: [
    ProductsGateway,
    ProductsService,
    ProductsRepository,
    RealTimeSalesService,
  ],
  exports: [ProductsService, ProductsRepository],
})
export class ProductsModule {}
