import { Module } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CompanyController } from './company.controller';
import { CompanyGateway } from './company.gateway';
import { PrismaModule } from '../database/prisma.module';
import { CloudinaryModule } from '../common/cloudinary/cloudinary.module';

@Module({
  imports: [PrismaModule, CloudinaryModule],
  controllers: [CompanyController],
  providers: [CompanyService, CompanyGateway],
  exports: [CompanyService],
})
export class CompanyModule {}
