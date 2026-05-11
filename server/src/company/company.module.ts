// ============================================================================
// COMPANY MODULE
// ============================================================================

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { PrismaModule } from '@/database/prisma.module';
import { CloudinaryModule } from '@/common/cloudinary/cloudinary.module';

import { CompanyController } from './company.controller';
import { CompanyGateway } from './company.gateway';
import { CompanyRepository } from './company.repository';
import { CompanyService } from './company.service';
import { IdempotencyService } from '@/common/services/idempotency.service';

@Module({
  imports: [
    PrismaModule,
    CloudinaryModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret:
          configService.get<string>('JWT_SECRET') || process.env['JWT_SECRET'],
      }),
    }),
  ],
  controllers: [CompanyController],
  providers: [
    CompanyRepository,
    CompanyService,
    CompanyGateway,
    IdempotencyService,
  ],
  exports: [CompanyService, CompanyRepository],
})
export class CompanyModule {}
