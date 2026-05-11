import { Module } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';
import { PrismaModule } from '@/database/prisma.module';

@Module({
  imports: [PrismaModule, CloudinaryModule],
  providers: [InvoiceService],
  exports: [InvoiceService],
})
export class InvoiceModule {}
