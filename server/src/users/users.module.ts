// ============================================================================
// USERS MODULE - Configuration centrale du module utilisateurs
// ============================================================================
// Ordre d'export: Repository -> Service -> Gateway -> Controller
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

// Modules externes
import { PrismaModule } from '@/database/prisma.module';
import { CloudinaryModule } from '@/common/cloudinary/cloudinary.module';
import { ProductsModule } from '@/products/products.module';
import { CompanyModule } from '@/company/company.module';

// Controllers
import { UsersController } from './users.controller';

// Gateway
import { UsersGateway } from './users.gateway';

// Services (ordre: repository -> service principal)
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';
import { CompanyGateway } from '@/company/company.gateway';

@Module({
  imports: [
    PrismaModule,
    CloudinaryModule,
    ProductsModule,
    CompanyModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
  ],
  controllers: [UsersController],
  providers: [UsersRepository, UsersService, UsersGateway, CompanyGateway],
  exports: [UsersService, UsersRepository],
})
export class UsersModule {}
