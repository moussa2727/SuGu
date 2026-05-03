// ============================================================================
// COMPANY MODULE - Configuration centrale du module société (profil manager)
// ============================================================================
// Ordre d'export: Repository -> Service -> Gateway -> Controller
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

// Modules externes
import { PrismaModule } from '@/database/prisma.module';
import { CloudinaryModule } from '@/common/cloudinary/cloudinary.module';

// Controllers
import { CompanyController } from './company.controller';

// Gateway
import { CompanyGateway } from './company.gateway';

// Services (ordre: repository -> service principal)
import { CompanyRepository } from './company.repository';
import { CompanyService } from './company.service';

@Module({
  imports: [
    PrismaModule,
    CloudinaryModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET,
      }),
    }),
  ],
  controllers: [CompanyController],
  providers: [CompanyRepository, CompanyService, CompanyGateway],
  exports: [CompanyService, CompanyRepository, CompanyGateway],
})
export class CompanyModule {}
