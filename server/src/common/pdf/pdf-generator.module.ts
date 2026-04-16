import { Module } from '@nestjs/common';
import { PdfGeneratorService } from './pdf-generator.service';
import { PdfStorageService } from './pdf-storage.service';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Module({
  imports: [CloudinaryModule],
  providers: [PdfGeneratorService, PdfStorageService],
  exports: [PdfGeneratorService],
})
export class PdfGeneratorModule {}
